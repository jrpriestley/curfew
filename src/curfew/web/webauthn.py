"""Passkeys (WebAuthn), checked with the standard library alone.

A passkey is a key pair the phone or computer keeps (an iPhone in its keychain, behind Face
ID); curfew keeps only its public half. Adding one, the browser hands over that public key
in a CBOR object; signing in, it signs a fresh challenge with the private key. Only ES256
keys (ECDSA on P-256 with SHA-256, what every platform makes) are taken, and attestation (a
maker's proof of the device) isn't asked for: the house only needs to know it's the same key.
"""

import base64
import hashlib
import json
import struct

# P-256 (NIST, also secp256r1): the curve y^2 = x^3 + ax + b over the field of P, its base
# point G of order N.
P = 0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF
A = P - 3
B = 0x5AC635D8AA3A93E7B3EBBD55769886BC651D06B0CC53B0F63BCE3C3E27D2604B
N = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551
G = (
    0x6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296,
    0x4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5,
)
ES256 = -7

# The authenticator's flags: the user was there (pressed, looked), was verified (Face ID,
# a fingerprint, a PIN), and a new key's data follows.
USER_PRESENT, USER_VERIFIED, KEY_INCLUDED = 0x01, 0x04, 0x40

Point = tuple[int, int] | None  # None is the point at infinity


def b64url(data: bytes) -> str:
    """Encode bytes as unpadded base64url, as WebAuthn's JSON does."""
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def unb64url(text: str) -> bytes:
    """Decode unpadded base64url; ValueError if it isn't."""
    try:
        return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))
    except (ValueError, TypeError) as error:
        raise ValueError("not base64url") from error


# ------------------------------------------------------------------------------- CBOR --
def cbor(data: bytes, at: int = 0) -> tuple[object, int]:
    """Decode one CBOR item at ``at``: return it and where the next starts.

    Enough of CBOR for WebAuthn: integers, byte and text strings, arrays, maps, and the
    simple values; no tags, floats or indefinite lengths. ValueError if it's anything else.
    """
    try:
        head = data[at]
        major, extra, at = head >> 5, head & 31, at + 1
        if extra < 24:
            length = extra
        elif extra in (24, 25, 26, 27):
            size = 1 << (extra - 24)
            length = int.from_bytes(data[at : at + size], "big")
            if len(data) < at + size:
                raise ValueError("cut short")
            at += size
        else:
            raise ValueError("unsupported length")
        if major == 0:
            return length, at
        if major == 1:
            return -1 - length, at
        if major in (2, 3):
            if len(data) < at + length:
                raise ValueError("cut short")
            raw = data[at : at + length]
            return (raw if major == 2 else raw.decode()), at + length
        if major == 4:
            items = []
            for _ in range(length):
                item, at = cbor(data, at)
                items.append(item)
            return items, at
        if major == 5:
            mapping = {}
            for _ in range(length):
                key, at = cbor(data, at)
                mapping[key], at = cbor(data, at)
            return mapping, at
        if major == 7 and extra in (20, 21, 22):
            return {20: False, 21: True, 22: None}[extra], at
    except (IndexError, UnicodeDecodeError, TypeError) as error:
        raise ValueError("bad CBOR") from error
    raise ValueError("unsupported CBOR")


# ---------------------------------------------------------------------------- P-256 --
def _add(one: Point, two: Point) -> Point:
    if one is None:
        return two
    if two is None:
        return one
    (x1, y1), (x2, y2) = one, two
    if x1 == x2:
        if (y1 + y2) % P == 0:
            return None
        slope = (3 * x1 * x1 + A) * pow(2 * y1, -1, P) % P
    else:
        slope = (y2 - y1) * pow(x2 - x1, -1, P) % P
    x3 = (slope * slope - x1 - x2) % P
    return x3, (slope * (x1 - x3) - y1) % P


def _times(k: int, point: Point) -> Point:
    total: Point = None
    while k:
        if k & 1:
            total = _add(total, point)
        point = _add(point, point)
        k >>= 1
    return total


def on_curve(x: int, y: int) -> bool:
    """Return True if (x, y) is a point of P-256."""
    return 0 <= x < P and 0 <= y < P and (y * y - x * x * x - A * x - B) % P == 0


def _der_pair(signature: bytes) -> tuple[int, int]:
    """Read an ECDSA signature's DER SEQUENCE { INTEGER r, INTEGER s }."""
    if len(signature) < 8 or signature[0] != 0x30 or signature[1] != len(signature) - 2:
        raise ValueError("not a DER signature")
    numbers, at = [], 2
    for _ in range(2):
        if signature[at] != 0x02:
            raise ValueError("not a DER integer")
        size = signature[at + 1]
        numbers.append(int.from_bytes(signature[at + 2 : at + 2 + size], "big"))
        at += 2 + size
    if at != len(signature):
        raise ValueError("trailing bytes")
    return numbers[0], numbers[1]


def verify_es256(x: int, y: int, message: bytes, signature: bytes) -> bool:
    """Return True if ``signature`` (DER) is the key (x, y)'s ECDSA signature of ``message``."""
    try:
        r, s = _der_pair(signature)
    except (ValueError, IndexError):
        return False
    if not (on_curve(x, y) and 0 < r < N and 0 < s < N):
        return False
    digest = int.from_bytes(hashlib.sha256(message).digest(), "big")
    w = pow(s, -1, N)
    point = _add(_times(digest * w % N, G), _times(r * w % N, (x, y)))
    return point is not None and point[0] % N == r


# ------------------------------------------------------------------------- WebAuthn --
def _auth_data(data: bytes, rp_id: str) -> tuple[int, int, int]:
    """Check the authenticator data's site and flags; return (flags, count, end of header)."""
    if len(data) < 37:
        raise ValueError("authenticator data too short")
    if data[:32] != hashlib.sha256(rp_id.encode()).digest():
        raise ValueError("for another site")
    flags = data[32]
    if not flags & USER_PRESENT or not flags & USER_VERIFIED:
        raise ValueError("not verified")  # Face ID (or the like) wasn't used
    return flags, struct.unpack(">I", data[33:37])[0], 37


def _client_data(raw: bytes, kind: str, challenge: str, origin: str) -> None:
    """Check what the browser says it signed: for this, for our challenge, from our site."""
    try:
        said = json.loads(raw)
    except ValueError as error:
        raise ValueError("bad client data") from error
    if not isinstance(said, dict) or said.get("type") != kind:
        raise ValueError("wrong kind")
    if said.get("challenge") != challenge:
        raise ValueError("wrong challenge")
    if said.get("origin") != origin:
        raise ValueError("wrong origin")


def check_new_key(
    client_data: bytes, attestation: bytes, challenge: str, origin: str, rp_id: str
) -> tuple[bytes, int, int]:
    """Check a new passkey (navigator.credentials.create's response).

    Return its id and public key (x, y); ValueError if it isn't good.
    """
    _client_data(client_data, "webauthn.create", challenge, origin)
    made, _end = cbor(attestation)
    if not isinstance(made, dict) or not isinstance(made.get("authData"), bytes):
        raise ValueError("bad attestation")
    data = made["authData"]
    flags, _count, at = _auth_data(data, rp_id)
    if not flags & KEY_INCLUDED or len(data) < at + 18:
        raise ValueError("no key")
    size = int.from_bytes(data[at + 16 : at + 18], "big")
    key_id = data[at + 18 : at + 18 + size]
    if len(key_id) != size or not size:
        raise ValueError("no key id")
    key, _end = cbor(data, at + 18 + size)
    if not isinstance(key, dict) or key.get(1) != 2 or key.get(3) != ES256 or key.get(-1) != 1:
        raise ValueError("not an ES256 key")
    x, y = key.get(-2), key.get(-3)
    if not isinstance(x, bytes) or not isinstance(y, bytes) or len(x) != 32 or len(y) != 32:
        raise ValueError("bad key")
    x_int, y_int = int.from_bytes(x, "big"), int.from_bytes(y, "big")
    if not on_curve(x_int, y_int):
        raise ValueError("not on the curve")
    return key_id, x_int, y_int


def check_signed(
    client_data: bytes,
    auth_data: bytes,
    signature: bytes,
    challenge: str,
    origin: str,
    rp_id: str,
    key: tuple[int, int],
) -> None:
    """Check a sign-in (navigator.credentials.get's response) against a kept key.

    ValueError if it isn't good. The signature count isn't checked: iCloud's passkeys, synced
    between devices, always give 0.
    """
    _client_data(client_data, "webauthn.get", challenge, origin)
    _auth_data(auth_data, rp_id)
    signed = auth_data + hashlib.sha256(client_data).digest()
    if not verify_es256(key[0], key[1], signed, signature):
        raise ValueError("bad signature")
