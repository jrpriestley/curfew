"""Passkeys: the CBOR and P-256 checks, the store, signing in with one, and the lock."""

import hashlib
import json
import secrets
import struct
import urllib.parse

import pytest

from curfew.web import auth, webauthn
from curfew.web.pages.home import render_options
from curfew.web.webauthn import G, N, b64url


def cbor_out(item: object) -> bytes:
    """Encode what WebAuthn uses (ints, bytes, text, maps) as CBOR, as a browser would."""

    def head(major: int, length: int) -> bytes:
        if length < 24:
            return bytes([major << 5 | length])
        for extra, size in ((24, 1), (25, 2), (26, 4), (27, 8)):
            if length < 1 << (8 * size):
                return bytes([major << 5 | extra]) + length.to_bytes(size, "big")
        raise ValueError(length)

    if isinstance(item, bool):
        return bytes([0xF5 if item else 0xF4])
    if isinstance(item, int):
        return head(0, item) if item >= 0 else head(1, -1 - item)
    if isinstance(item, bytes):
        return head(2, len(item)) + item
    if isinstance(item, str):
        return head(3, len(item.encode())) + item.encode()
    if isinstance(item, dict):
        return head(5, len(item)) + b"".join(cbor_out(k) + cbor_out(v) for k, v in item.items())
    raise TypeError(item)


def der(r: int, s: int) -> bytes:
    def integer(value: int) -> bytes:
        raw = value.to_bytes(33, "big").lstrip(b"\0") or b"\0"
        raw = b"\0" + raw if raw[0] & 0x80 else raw
        return b"\x02" + bytes([len(raw)]) + raw

    body = integer(r) + integer(s)
    return b"\x30" + bytes([len(body)]) + body


class Phone:
    """A stand-in authenticator: a P-256 key, Face ID always passed."""

    def __init__(self, rp_id: str, origin: str) -> None:
        self.rp_id, self.origin = rp_id, origin
        self.secret = secrets.randbelow(N - 1) + 1
        self.x, self.y = webauthn._times(self.secret, G)
        self.key_id = secrets.token_bytes(16)

    def sign(self, message: bytes) -> bytes:
        digest = int.from_bytes(hashlib.sha256(message).digest(), "big")
        while True:
            k = secrets.randbelow(N - 1) + 1
            r = webauthn._times(k, G)[0] % N
            s = pow(k, -1, N) * (digest + r * self.secret) % N
            if r and s:
                return der(r, s)

    def client_data(self, kind: str, challenge: str, origin: str | None = None) -> bytes:
        said = {"type": kind, "challenge": challenge, "origin": origin or self.origin}
        return json.dumps(said).encode()

    def create(self, challenge: str, flags: int = 0x45, rp_id: str | None = None) -> dict:
        key = {1: 2, 3: -7, -1: 1, -2: self.x.to_bytes(32, "big"), -3: self.y.to_bytes(32, "big")}
        data = (
            hashlib.sha256((rp_id or self.rp_id).encode()).digest()
            + bytes([flags])
            + struct.pack(">I", 0)
            + bytes(16)
            + len(self.key_id).to_bytes(2, "big")
            + self.key_id
            + cbor_out(key)
        )
        made = cbor_out({"fmt": "none", "attStmt": {}, "authData": data})
        return {
            "clientData": self.client_data("webauthn.create", challenge),
            "attestation": made,
        }

    def get(self, challenge: str, flags: int = 0x05) -> dict:
        data = hashlib.sha256(self.rp_id.encode()).digest() + bytes([flags]) + bytes(4)
        client = self.client_data("webauthn.get", challenge)
        return {
            "id": b64url(self.key_id),
            "clientData": client,
            "authData": data,
            "signature": self.sign(data + hashlib.sha256(client).digest()),
        }


def test_cbor_reads_what_webauthn_sends_and_refuses_the_rest() -> None:
    item = {"fmt": "none", 3: -7, -2: b"\x01\x02", "n": [1, 2, True], "big": 70000}
    assert webauthn.cbor(cbor_out({k: v for k, v in item.items() if k != "n"}))[0] == {
        "fmt": "none",
        3: -7,
        -2: b"\x01\x02",
        "big": 70000,
    }
    for junk in (b"", b"\x5f", b"\x58", b"\xa1\x01", b"\xc0\x01", b"\x44ab"):
        with pytest.raises(ValueError):
            webauthn.cbor(junk)


def test_a_p256_signature_is_checked() -> None:
    phone = Phone("homehub", "https://homehub:8088")
    signature = phone.sign(b"hello")
    assert webauthn.verify_es256(phone.x, phone.y, b"hello", signature)
    assert not webauthn.verify_es256(phone.x, phone.y, b"hellO", signature)
    other = Phone("homehub", "https://homehub:8088")
    assert not webauthn.verify_es256(other.x, other.y, b"hello", signature)
    assert not webauthn.verify_es256(phone.x, phone.y, b"hello", signature[:-1])
    assert not webauthn.verify_es256(phone.x, phone.y + 1, b"hello", signature)  # off the curve


def test_a_new_passkey_must_be_ours_and_face_id_used() -> None:
    phone, site = Phone("homehub", "https://homehub:8088"), ("https://homehub:8088", "homehub")
    made = phone.create("abc")
    assert webauthn.check_new_key(made["clientData"], made["attestation"], "abc", *site) == (
        phone.key_id,
        phone.x,
        phone.y,
    )
    for wrong in (
        ("xyz", *site),  # another challenge
        ("abc", "https://evil:8088", "homehub"),  # another site's page
        ("abc", "https://homehub:8088", "evil"),  # for another site
    ):
        with pytest.raises(ValueError):
            webauthn.check_new_key(made["clientData"], made["attestation"], *wrong)
    unverified = phone.create("abc", flags=0x41)  # present, but no Face ID
    with pytest.raises(ValueError):
        webauthn.check_new_key(unverified["clientData"], unverified["attestation"], "abc", *site)


def test_the_store_keeps_public_keys_only_and_a_challenge_once(tmp_path) -> None:
    path = tmp_path / "passkeys.json"
    keys = auth.Passkeys(path)
    keys.add("al", "iPhone", "homehub", b"\x01\x02", 5, 6)
    assert path.stat().st_mode & 0o777 == 0o600
    again = auth.Passkeys(path)
    assert [key["name"] for key in again.of("al")] == ["iPhone"] and not again.of("cy")
    assert not again.remove("cy", b64url(b"\x01\x02")) and again.remove("al", b64url(b"\x01\x02"))
    challenge = keys.challenge("al")
    assert not keys.take(challenge) and not keys.take(challenge, "al")  # used up by the first
    assert keys.take(keys.challenge("al"), "al")


def test_a_passkeys_session_locks_when_put_away(monkeypatch) -> None:
    sessions, now = auth.Sessions(), [1000.0]
    monkeypatch.setattr(auth.time, "time", lambda: now[0])
    face, word = sessions.create("al", "passkey"), sessions.create("al")
    now[0] += auth.LOCK_SECONDS - 1
    assert sessions.valid(face)  # seen again: the wait starts over
    now[0] += auth.LOCK_SECONDS + 1
    assert not sessions.valid(face) and sessions.locked(face) and sessions.user(face) == "al"
    assert sessions.valid(word)  # a password's session doesn't lock


def form(fields: dict) -> str:
    return urllib.parse.urlencode(
        {
            key: b64url(value) if isinstance(value, bytes) else value
            for key, value in fields.items()
        }
    )


def test_add_a_passkey_then_sign_in_with_it(server, monkeypatch) -> None:
    app, request = server
    phone = Phone("127.0.0.1", f"https://{request.host}")
    mine = f"{auth.SESSION_COOKIE}={app.sessions.create('al')}"
    response, body = request("POST", "/passkey/begin", "purpose=add", signed_in=False, cookie=mine)
    begun = json.loads(body)
    assert begun["rp"]["id"] == "127.0.0.1" and begun["user"]["name"] == "al"
    added = phone.create(begun["challenge"])
    fields = form({"challenge": begun["challenge"], "name": "iPhone", **added})
    assert request("POST", "/passkey/add", fields, signed_in=False, cookie=mine)[0].status == 204
    assert [key["user"] for key in app.passkeys.keys] == ["al"]
    # Signed out, the sign-in page offers it; signing in gives a passkey's session.
    assert "data-passkey-signin" in request("GET", "/", signed_in=False)[1]
    challenge = json.loads(request("POST", "/passkey/begin", "purpose=signin", False)[1])
    answer = phone.get(challenge["challenge"])
    response, _ = request(
        "POST", "/passkey/signin", form({"challenge": challenge["challenge"], **answer}), False
    )
    assert response.status == 204
    cookies = response.headers.get_all("Set-Cookie")
    token = cookies[0].split(";")[0].split("=", 1)[1]
    assert app.sessions.user(token) == "al" and app.sessions.by(token) == "passkey"
    assert cookies[1].startswith("curfew_passkey=1;")  # this device signs in with one
    # The same answer again is refused: its challenge is used up.
    replay = form({"challenge": challenge["challenge"], **answer})
    assert request("POST", "/passkey/signin", replay, False)[0].status == 401
    # Put away too long, it's locked: pages say so, feeds refuse.
    app.sessions.seen[auth._hashed(token)] -= auth.LOCK_SECONDS + 1
    cookie = f"{auth.SESSION_COOKIE}={token}"
    assert "Unlock with a passkey" in request("GET", "/", signed_in=False, cookie=cookie)[1]
    assert request("GET", "/live.json", signed_in=False, cookie=cookie)[0].status == 401


def test_a_forged_or_foreign_sign_in_is_refused(server) -> None:
    app, request = server
    phone = Phone("127.0.0.1", f"https://{request.host}")
    app.passkeys.add("al", "iPhone", "127.0.0.1", phone.key_id, phone.x, phone.y)
    stranger = Phone("127.0.0.1", f"https://{request.host}")
    stranger.key_id = phone.key_id  # claims the iPhone's key, signs with its own
    challenge = json.loads(request("POST", "/passkey/begin", "purpose=signin", False)[1])
    forged = form({"challenge": challenge["challenge"], **stranger.get(challenge["challenge"])})
    assert request("POST", "/passkey/signin", forged, False)[0].status == 401
    app.passkeys.add("nobody", "iPhone", "127.0.0.1", b"\x09", phone.x, phone.y)
    phone.key_id = b"\x09"  # a real key, but its account can't sign in
    challenge = json.loads(request("POST", "/passkey/begin", "purpose=signin", False)[1])
    theirs = form({"challenge": challenge["challenge"], **phone.get(challenge["challenge"])})
    assert request("POST", "/passkey/signin", theirs, False)[0].status == 401


def test_options_list_the_accounts_passkeys() -> None:
    keys = [{"id": "AQ", "name": "<iPhone>", "added": 1764000000}]
    shown = render_options(keys, {})
    assert '<details class="fold" data-fold="account">' in shown  # shut till opened
    assert "data-passkey-add hidden" in shown and "1 passkey<" in shown
    assert 'data-fold="account" open' in render_options([], {"account": True})
    assert "&lt;iPhone&gt;" in shown and 'name="id" value="AQ"' in shown


def test_the_short_name_goes_on_to_the_dotted_one(server) -> None:
    _app, request = server
    response, _body = request("GET", "/devices?sort=seen", name="curfew")
    assert response.status == 302
    assert response.getheader("Location") == "https://curfew.home.arpa/devices?sort=seen"


def test_a_passkey_makes_it_the_only_way_in(server) -> None:
    """Once an account has a passkey, its password signs in no more (nor do sessions begun
    with it), until curfew passkeys --reset takes the account's passkeys away."""
    app, request = server
    phone = Phone("127.0.0.1", f"https://{request.host}")
    adding = app.sessions.create("al")
    elsewhere = f"{auth.SESSION_COOKIE}={app.sessions.create('al')}"
    mine = f"{auth.SESSION_COOKIE}={adding}"
    _response, body = request(
        "POST", "/passkey/begin", "purpose=add", signed_in=False, cookie=mine
    )
    begun = json.loads(body)
    fields = form({"challenge": begun["challenge"], **phone.create(begun["challenge"])})
    assert request("POST", "/passkey/add", fields, signed_in=False, cookie=mine)[0].status == 204
    assert app.sessions.by(adding) == "passkey"  # Face ID was used to add it
    assert "data-passkey-signin" not in request("GET", "/", signed_in=False, cookie=mine)[1]
    assert "data-passkey-signin" in request("GET", "/", signed_in=False, cookie=elsewhere)[1]
    response, body = request("POST", "/login", "user=al&password=right", signed_in=False)
    assert response.status == 403 and "signs in with its passkey" in body
    assert app.passkeys.reset("al") == 1
    assert "data-passkey-signin" not in request("GET", "/", signed_in=False, cookie=elsewhere)[1]


def test_passkeys_kept_are_read_again_when_changed(tmp_path) -> None:
    path = tmp_path / "passkeys.json"
    page, command = auth.Passkeys(path), auth.Passkeys(path)
    page.add("al", "iPhone", "curfew.home.arpa", b"\x01", 1, 2)
    assert command.reset("al") == 1  # sudo curfew passkeys --reset al, with the page running
    assert page.of("al") == []


def test_a_passkey_device_is_asked_for_its_passkey_first(server) -> None:
    """Where a passkey signed in before (curfew_passkey), the sign-in page leads with it and
    asks for it at once, the password folded away; not just after signing out, nor after a
    password's been tried. Elsewhere the name field offers saved passkeys."""
    app, request = server
    plain = request("GET", "/", signed_in=False)[1]
    assert 'autocomplete="username webauthn"' in plain and "data-password" not in plain
    device = "curfew_passkey=1"
    first = request("GET", "/", signed_in=False, cookie=device)[1]
    assert (
        "data-passkey-auto" in first and '<details class="password-signin" data-password>' in first
    )
    assert first.index("data-passkey-signin") < first.index('action="/login"')
    assert "data-passkey-auto" not in request("GET", "/?out=1", signed_in=False, cookie=device)[1]
    response, _ = request("POST", "/logout")
    assert response.getheader("Location") == "/?out=1"
    # A password tried for an account with a passkey: the passkey first, not asked for.
    app.passkeys.add("al", "iPhone", "curfew.home.arpa", b"\x01", 1, 2)
    response, refused = request("POST", "/login", "user=al&password=x", signed_in=False)
    assert response.status == 403 and "data-password" in refused
    assert "data-passkey-auto" not in refused
