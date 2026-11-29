# CultPop End-to-End Encryption (E2EE) Security Architecture

> **Current Transport & Storage Status**: CultPop currently encrypts all messages in transit via HTTPS/TLS and stores direct and group messages in MongoDB Atlas encrypted at rest. Messages are **not yet** end-to-end encrypted on the client; this document defines the target WebCrypto architecture before client-side keypairs are enabled.

## 1. Key Generation & Storage
- On account initialization, each device generates a non-extractable **ECDH P-256** identity/device keypair via `window.crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey', 'deriveBits'])`.
- The private key remains in browser `IndexedDB` (`CryptoKey` handle); it is never transmitted to CultPop servers.
- The public key is exported as JWK and published to `/api/user/keys` (`user.publicKeys[]`).

## 2. Session Key Derivation (1:1 DMs)
- Sender fetches recipient's latest P-256 public key(s).
- Sender derives a shared secret using ECDH, then runs **HKDF-SHA256** (`info: 'cultpop-dm-v1'`) to derive an ephemeral **AES-GCM-256** content encryption key.
- A random 96-bit IV (`crypto.getRandomValues(new Uint8Array(12))`) is generated per message.

## 3. Envelope Format
```json
{
  "version": 1,
  "alg": "ECDH-P256+AES-GCM-256",
  "senderKeyId": "<fingerprint>",
  "iv": "<base64-12-bytes>",
  "ciphertext": "<base64-aes-gcm-output>"
}
```
- The server stores only the opaque envelope (`ciphertext` + `iv` + routing metadata) and enforces `allowMessages` / Message Request rules without ever inspecting plaintext.

## 4. Group Conversations
- Group chats use a per-group symmetric **AES-GCM-256** sender key rotated on member removal, wrapped individually for each member's P-256 public key.

## 5. Key Verification & Recovery
- Users can compare 60-digit safety-number fingerprints derived from `SHA-256(sort([pubKeyA, pubKeyB]))`.
- Multi-device sync uses an optional user-chosen passphrase with **PBKDF2 / Argon2id** wrapping of a backup keypair.

