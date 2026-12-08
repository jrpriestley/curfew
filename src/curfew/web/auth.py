"""Sign-in: passwords checked against /etc/shadow, passkeys, sessions and lockout."""

import ctypes
import ctypes.util
import hashlib
import hmac
import json
import os
import secrets
import threading
import time
from pathlib import Path

from curfew.config import ALLOWED_USERS, SHADOW_FILE, TV_KEY_FILE, VIEWERS
from curfew.web.webauthn import b64url

SESSION_COOKIE = "hr_session"


TV_COOKIE = "hr_tv"  # the TV dashboard's key, sent only to /tv


SESSION_SECONDS = 12 * 3600


MAX_FAILURES = 5


LOCKOUT_SECONDS = 600


# A session begun with a passkey locks after this long unseen (no page or feed asked for:
# on a phone, the app put away), and wants the passkey (Face ID) again.
LOCK_SECONDS = 300


# How long a passkey challenge may be answered in.
CHALLENGE_SECONDS = 120


class Shadow:
    """Check passwords against /etc/shadow via the system libcrypt."""

    def __init__(self, path: Path = SHADOW_FILE) -> None:
        """Load libcrypt; crypt() is not thread-safe, so calls share a lock."""
        self.path = path
        self.lock = threading.Lock()
        self.libcrypt = ctypes.CDLL(ctypes.util.find_library("crypt") or "libcrypt.so.1")
        self.libcrypt.crypt.restype = ctypes.c_char_p
        self.libcrypt.crypt.argtypes = [ctypes.c_char_p, ctypes.c_char_p]

    def verify(self, user: str, password: str) -> bool:
        """Return True if the password matches the user's shadow hash."""
        if user not in ALLOWED_USERS | VIEWERS:
            return False
        stored = ""
        for line in self.path.read_text().splitlines():
            parts = line.split(":")
            if parts[0] == user and len(parts) > 1:
                stored = parts[1]
        if not stored.startswith("$"):
            return False  # locked or passwordless account
        with self.lock:
            computed = self.libcrypt.crypt(password.encode(), stored.encode())
        return bool(computed) and hmac.compare_digest(computed.decode(), stored)


def _hashed(token: str | None) -> str:
    return hashlib.sha256((token or "").encode()).hexdigest()


class Sessions:
    """Login sessions and per-address failure lockout.

    The sessions are kept in ``path`` (when given), so a restart (every update) doesn't sign
    everyone out: only each token's hash, so the file can't be used to sign in. Failures, and
    when each session was last seen, are kept in memory only: after a restart a passkey's
    session is locked.
    """

    def __init__(self, path: Path | None = None) -> None:
        """Start with the sessions kept, if any."""
        self.lock = threading.Lock()
        self.path = path
        # token's hash -> expiry, who signed in, and how ("password" or "passkey")
        self.tokens: dict[str, tuple[float, str, str]] = {}
        self.seen: dict[str, float] = {}
        self.failures: dict[str, list[float]] = {}
        try:
            kept = json.loads(path.read_text()) if path else {}
            now = time.time()
            self.tokens = {
                key: (float(held[0]), str(held[1]), str(held[2]) if len(held) > 2 else "password")
                for key, held in kept.items()
                if held[0] > now
            }
        except (OSError, ValueError, TypeError):
            self.tokens = {}

    def save(self) -> None:
        """Write the sessions out, readable by root alone (called with the lock held)."""
        if self.path is None:
            return
        try:
            spare = self.path.with_suffix(".tmp")
            spare.write_text(json.dumps(self.tokens))
            os.chmod(spare, 0o600)
            os.replace(spare, self.path)
        except OSError:
            pass  # then they last till the next restart, as they always did

    def create(self, user: str = "", by: str = "password") -> str:
        """Return a new session token for ``user``, signed in ``by`` (forget expired ones)."""
        token = secrets.token_urlsafe(32)
        now = time.time()
        with self.lock:
            self.tokens = {key: kept for key, kept in self.tokens.items() if kept[0] > now}
            self.seen = {key: at for key, at in self.seen.items() if key in self.tokens}
            self.tokens[_hashed(token)] = (now + SESSION_SECONDS, user, by)
            self.seen[_hashed(token)] = now
            self.save()
        return token

    def user(self, token: str | None) -> str | None:
        """Return who a live session token belongs to, or None (locked ones too)."""
        with self.lock:
            expiry, user, _by = self.tokens.get(_hashed(token), (0.0, "", ""))
            if expiry < time.time():
                return None
            return user

    def by(self, token: str | None) -> str:
        """Return how a session was signed in ("password", "passkey"), or ''."""
        with self.lock:
            held = self.tokens.get(_hashed(token))
            return held[2] if held else ""

    def locked(self, token: str | None) -> bool:
        """Return True for a passkey's session unseen for LOCK_SECONDS."""
        with self.lock:
            key = _hashed(token)
            held = self.tokens.get(key)
            return (
                bool(held)
                and held[2] == "passkey"
                and (time.time() - self.seen.get(key, 0.0) > LOCK_SECONDS)
            )

    def valid(self, token: str | None) -> bool:
        """Return True for a live, unlocked session token, and note it as seen now."""
        if self.user(token) is None or self.locked(token):
            return False
        with self.lock:
            self.seen[_hashed(token)] = time.time()
        return True

    def upgrade(self, token: str | None) -> None:
        """Make a session a passkey's (its Face ID was just used to add one)."""
        with self.lock:
            key = _hashed(token)
            if key in self.tokens:
                self.tokens[key] = (*self.tokens[key][:2], "passkey")
                self.seen[key] = time.time()
                self.save()

    def end(self, token: str | None) -> None:
        """Forget a session token."""
        with self.lock:
            self.seen.pop(_hashed(token), None)
            if self.tokens.pop(_hashed(token), None):
                self.save()

    def locked_out(self, address: str) -> bool:
        """Return True if this address failed too often recently."""
        cutoff = time.time() - LOCKOUT_SECONDS
        with self.lock:
            recent = [stamp for stamp in self.failures.get(address, []) if stamp > cutoff]
            self.failures[address] = recent
            return len(recent) >= MAX_FAILURES

    def record_failure(self, address: str) -> None:
        """Note a failed login from this address (and forget other addresses' old ones)."""
        now = time.time()
        with self.lock:
            self.failures = {
                key: recent
                for key, stamps in self.failures.items()
                if (recent := [stamp for stamp in stamps if stamp > now - LOCKOUT_SECONDS])
            }
            self.failures.setdefault(address, []).append(now)


class Passkeys:
    """Each account's passkeys, kept in ``path`` (root's alone), and the challenges out.

    Only public keys are kept: the file can't be used to sign in. A challenge is answered
    once, within CHALLENGE_SECONDS.
    """

    def __init__(self, path: Path | None = None) -> None:
        """Start with the passkeys kept, if any."""
        self.lock = threading.Lock()
        self.path = path
        self.challenges: dict[str, tuple[float, str]] = {}  # challenge -> expiry, for whom
        self.keys: list[dict] = []
        self.stamp: float | None = None
        with self.lock:
            self.fresh()

    def fresh(self) -> None:
        """Read the file again if it changed since (curfew passkeys --reset, while the page
        runs); called with the lock held."""
        try:
            stamp = self.path.stat().st_mtime if self.path else None
        except OSError:
            stamp = None
        if stamp == self.stamp:
            return
        self.stamp = stamp
        try:
            kept = json.loads(self.path.read_text()) if self.path and stamp else []
            self.keys = [key for key in kept if isinstance(key, dict)]
        except (OSError, ValueError):
            self.keys = []

    def save(self) -> None:
        """Write the passkeys out, readable by root alone (called with the lock held)."""
        if self.path is None:
            return
        spare = self.path.with_suffix(".tmp")
        spare.write_text(json.dumps(self.keys, indent=1))
        os.chmod(spare, 0o600)
        os.replace(spare, self.path)
        self.stamp = self.path.stat().st_mtime

    def challenge(self, user: str = "") -> str:
        """Return a new challenge (for ``user`` adding a passkey, or '' to sign in)."""
        challenge = b64url(secrets.token_bytes(32))
        now = time.time()
        with self.lock:
            self.challenges = {key: held for key, held in self.challenges.items() if held[0] > now}
            self.challenges[challenge] = (now + CHALLENGE_SECONDS, user)
        return challenge

    def take(self, challenge: str, user: str = "") -> bool:
        """Use up a challenge; True if it was ours, live and for ``user``."""
        with self.lock:
            expiry, whose = self.challenges.pop(challenge, (0.0, ""))
        return expiry > time.time() and whose == user

    def add(self, user: str, name: str, rp_id: str, key_id: bytes, x: int, y: int) -> None:
        """Keep a new passkey for ``user``, for the site ``rp_id``."""
        with self.lock:
            self.fresh()
            self.keys = [key for key in self.keys if key["id"] != b64url(key_id)]
            self.keys.append(
                {
                    "id": b64url(key_id),
                    "user": user,
                    "name": name[:40] or "Passkey",
                    "rp": rp_id,
                    "x": format(x, "064x"),
                    "y": format(y, "064x"),
                    "added": int(time.time()),
                }
            )
            self.save()

    def find(self, key_id: str) -> dict | None:
        """Return the passkey with this id, or None."""
        with self.lock:
            self.fresh()
            return next((dict(key) for key in self.keys if key["id"] == key_id), None)

    def of(self, user: str) -> list[dict]:
        """Return ``user``'s passkeys, oldest first."""
        with self.lock:
            self.fresh()
            return [dict(key) for key in self.keys if key["user"] == user]

    def reset(self, user: str) -> int:
        """Forget all of ``user``'s passkeys (their password signs in again); return how many."""
        with self.lock:
            self.fresh()
            kept = [key for key in self.keys if key["user"] != user]
            gone = len(self.keys) - len(kept)
            if gone:
                self.keys = kept
                self.save()
            return gone

    def remove(self, user: str, key_id: str) -> bool:
        """Forget one of ``user``'s passkeys; True if there was one."""
        with self.lock:
            self.fresh()
            kept = [key for key in self.keys if not (key["id"] == key_id and key["user"] == user)]
            if len(kept) == len(self.keys):
                return False
            self.keys = kept
            self.save()
            return True


def read_tv_key(path: Path = TV_KEY_FILE) -> str:
    """Return the TV dashboard's key, or '' when there's none (the link is off)."""
    try:
        return path.read_text().strip()
    except FileNotFoundError:
        return ""


def new_tv_key(path: Path = TV_KEY_FILE) -> str:
    """Make a new TV key, replacing any old one (whose link stops working); return it."""
    key = secrets.token_urlsafe(32)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.touch(mode=0o600)
    path.chmod(0o600)
    path.write_text(key + "\n")
    return key


def tv_key_valid(given: str | None, path: Path = TV_KEY_FILE) -> bool:
    """Return True if ``given`` is the TV key (never when the link is off)."""
    key = read_tv_key(path)
    return bool(key and given) and hmac.compare_digest(key.encode(), (given or "").encode())
