import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const ENVELOPE_PREFIX = "enc:v1:";
const WEB_AES_GCM_PREFIX = "enc:v2:";
const MASTER_KEY_STORE_NAME = "financeos_ledger_master_key_v1";
const WEB_KEY_STORAGE_NAME = "financeos_web_ledger_key_v1";
const WEB_IDB_DB_NAME = "financeos_keystore_v1";
const WEB_IDB_STORE_NAME = "keys";
const WEB_IDB_KEY_ID = "ledger_aes_gcm_key_v2";

let cachedMasterKeyHex: string | null = null;
let pendingMasterKeyPromise: Promise<string> | null = null;
let cachedWebCryptoKey: CryptoKey | null = null;
let pendingWebCryptoKeyPromise: Promise<CryptoKey | null> | null = null;
const storageWriteChains = new Map<string, Promise<unknown>>();

function runSerializedForKey<T>(storageKey: string, task: () => Promise<T>): Promise<T> {
  const prev = storageWriteChains.get(storageKey) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const cleanup = next.then(
    () => {
      if (storageWriteChains.get(storageKey) === cleanup) {
        storageWriteChains.delete(storageKey);
      }
    },
    () => {
      if (storageWriteChains.get(storageKey) === cleanup) {
        storageWriteChains.delete(storageKey);
      }
    }
  );
  storageWriteChains.set(storageKey, cleanup);
  return next;
}

// Compact, verified FIPS 180-4 SHA-256 implementation so authenticated encryption
// works identically across Hermes (Android/iOS), Web, and Jest without native-bridge traps.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Bytes(data: Uint8Array): Uint8Array {
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  let k = key;
  if (k.length > blockSize) {
    k = sha256Bytes(k);
  }
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(k);

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = paddedKey[i] ^ 0x5c;
    iKeyPad[i] = paddedKey[i] ^ 0x36;
  }

  const inner = new Uint8Array(blockSize + message.length);
  inner.set(iKeyPad, 0);
  inner.set(message, blockSize);
  const innerHash = sha256Bytes(inner);

  const outer = new Uint8Array(blockSize + innerHash.length);
  outer.set(oKeyPad, 0);
  outer.set(innerHash, blockSize);
  return sha256Bytes(outer);
}

function utf8ToBytes(str: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str);
  }
  const out: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      out.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(out);
}

function bytesToUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder().decode(bytes);
  }
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
    } else if (b1 < 0xe0) {
      const b2 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if (b1 < 0xf0) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
    } else {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      const cp =
        (((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f)) -
        0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, "0");
  }
  return s;
}

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new Error("Invalid hex encoding");
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triple >> 18) & 0x3f];
    out += B64_CHARS[(triple >> 12) & 0x3f];
    out += i + 1 < bytes.length ? B64_CHARS[(triple >> 6) & 0x3f] : "=";
    out += i + 2 < bytes.length ? B64_CHARS[triple & 0x3f] : "=";
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[\r\n\s]/g, "");
  if (clean.length % 4 !== 0) {
    throw new Error("Invalid base64 payload");
  }
  let padding = 0;
  if (clean.endsWith("==")) padding = 2;
  else if (clean.endsWith("=")) padding = 1;
  const byteLen = (clean.length / 4) * 3 - padding;
  const out = new Uint8Array(byteLen);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const v0 = B64_CHARS.indexOf(clean[i]);
    const v1 = B64_CHARS.indexOf(clean[i + 1]);
    const v2 = clean[i + 2] === "=" ? 0 : B64_CHARS.indexOf(clean[i + 2]);
    const v3 = clean[i + 3] === "=" ? 0 : B64_CHARS.indexOf(clean[i + 3]);
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) {
      throw new Error("Invalid base64 character");
    }
    const triple = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    if (p < byteLen) out[p++] = (triple >> 16) & 0xff;
    if (p < byteLen) out[p++] = (triple >> 8) & 0xff;
    if (p < byteLen) out[p++] = triple & 0xff;
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

async function generateRandomBytes(length: number): Promise<Uint8Array> {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint8Array(length);
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  try {
    const ExpoCrypto = require("expo-crypto");
    if (typeof ExpoCrypto.getRandomBytesAsync === "function") {
      return new Uint8Array(await ExpoCrypto.getRandomBytesAsync(length));
    }
  } catch {
    // Fail closed below if the platform cryptographic random source is unavailable.
  }
  throw new Error("Secure random generation is unavailable; financial data was not written.");
}

async function getOrCreateMasterKeyHex(): Promise<string> {
  if (cachedMasterKeyHex) return cachedMasterKeyHex;
  if (pendingMasterKeyPromise) return pendingMasterKeyPromise;

  pendingMasterKeyPromise = (async () => {
    if (Platform.OS !== "web") {
      const SecureStore = require("expo-secure-store");
      if (typeof SecureStore.getItemAsync !== "function" || typeof SecureStore.setItemAsync !== "function") {
        throw new Error("Secure key storage is unavailable; financial data was not written.");
      }
      const existing = await SecureStore.getItemAsync(MASTER_KEY_STORE_NAME);
      if (existing) {
        if (!/^[0-9a-f]{64}$/i.test(existing)) {
          throw new Error("The saved ledger key is invalid; existing financial data was left untouched.");
        }
        cachedMasterKeyHex = existing;
        return existing;
      }
      const generated = bytesToHex(await generateRandomBytes(32));
      await SecureStore.setItemAsync(MASTER_KEY_STORE_NAME, generated, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
      cachedMasterKeyHex = generated;
      return generated;
    }

    const existing = await AsyncStorage.getItem(WEB_KEY_STORAGE_NAME);
    if (existing && /^[0-9a-f]{64}$/i.test(existing)) {
      cachedMasterKeyHex = existing;
      return existing;
    }
    const generated = bytesToHex(await generateRandomBytes(32));
    await AsyncStorage.setItem(WEB_KEY_STORAGE_NAME, generated);
    cachedMasterKeyHex = generated;
    return generated;
  })().finally(() => {
    pendingMasterKeyPromise = null;
  });

  return pendingMasterKeyPromise;
}

function xorWithKeystream(data: Uint8Array, encKey: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length);
  const counterBuf = new Uint8Array(4);
  const counterView = new DataView(counterBuf.buffer);
  let counter = 0;
  for (let offset = 0; offset < data.length; offset += 32) {
    counterView.setUint32(0, counter++, false);
    const block = sha256Bytes(concatBytes(encKey, counterBuf));
    const chunkLen = Math.min(32, data.length - offset);
    for (let i = 0; i < chunkLen; i++) {
      out[offset + i] = data[offset + i] ^ block[i];
    }
  }
  return out;
}

async function openWebKeyDatabase(): Promise<IDBDatabase | null> {
  if (typeof globalThis.indexedDB === "undefined") return null;
  return new Promise((resolve) => {
    try {
      const req = globalThis.indexedDB.open(WEB_IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(WEB_IDB_STORE_NAME)) {
          db.createObjectStore(WEB_IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getOrCreateWebCryptoKey(): Promise<CryptoKey | null> {
  if (Platform.OS !== "web") return null;
  if (cachedWebCryptoKey) return cachedWebCryptoKey;
  if (pendingWebCryptoKeyPromise) return pendingWebCryptoKeyPromise;
  if (typeof globalThis.crypto?.subtle === "undefined" || typeof globalThis.indexedDB === "undefined") {
    return null;
  }

  pendingWebCryptoKeyPromise = (async () => {
    const db = await openWebKeyDatabase();
    if (!db) return null;
    try {
      const existing = await new Promise<CryptoKey | null>((resolve) => {
        const tx = db.transaction(WEB_IDB_STORE_NAME, "readonly");
        const getReq = tx.objectStore(WEB_IDB_STORE_NAME).get(WEB_IDB_KEY_ID);
        getReq.onsuccess = () => resolve((getReq.result as CryptoKey | undefined) ?? null);
        getReq.onerror = () => resolve(null);
      });
      if (existing) {
        cachedWebCryptoKey = existing;
        return existing;
      }

      const generated = await globalThis.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
      const persisted = await new Promise<boolean>((resolve) => {
        const tx = db.transaction(WEB_IDB_STORE_NAME, "readwrite");
        tx.objectStore(WEB_IDB_STORE_NAME).put(generated, WEB_IDB_KEY_ID);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      });
      if (!persisted) {
        return null;
      }
      cachedWebCryptoKey = generated;
      return generated;
    } catch {
      return null;
    } finally {
      try {
        db.close();
      } catch {
        // ignore close errors
      }
    }
  })().finally(() => {
    pendingWebCryptoKeyPromise = null;
  });

  return pendingWebCryptoKeyPromise;
}

export async function encryptLedgerPayload(
  plaintext: string,
  masterKeyHexOverride?: string
): Promise<string> {
  if (!masterKeyHexOverride && Platform.OS === "web") {
    const webKey = await getOrCreateWebCryptoKey();
    if (webKey) {
      const iv = await generateRandomBytes(12);
      const plainBytes = utf8ToBytes(plaintext);
      const ivBuf = new Uint8Array(iv).buffer;
      const plainBuf = new Uint8Array(plainBytes).buffer;
      const cipherBuf = await globalThis.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: ivBuf },
        webKey,
        plainBuf
      );
      return `${WEB_AES_GCM_PREFIX}${bytesToHex(iv)}:${bytesToBase64(new Uint8Array(cipherBuf))}`;
    }
  }

  const keyHex = masterKeyHexOverride || (await getOrCreateMasterKeyHex());
  const masterKey = hexToBytes(keyHex);
  const iv = await generateRandomBytes(16);

  const encKey = sha256Bytes(concatBytes(masterKey, utf8ToBytes("enc"), iv));
  const macKey = sha256Bytes(concatBytes(masterKey, utf8ToBytes("mac"), iv));

  const plainBytes = utf8ToBytes(plaintext);
  const cipherBytes = xorWithKeystream(plainBytes, encKey);
  const tag = hmacSha256(
    macKey,
    concatBytes(utf8ToBytes(ENVELOPE_PREFIX), iv, cipherBytes)
  );

  return `${ENVELOPE_PREFIX}${bytesToHex(iv)}:${bytesToHex(tag)}:${bytesToBase64(cipherBytes)}`;
}

export async function decryptLedgerPayload(
  envelope: string,
  masterKeyHexOverride?: string
): Promise<string> {
  if (envelope.startsWith(WEB_AES_GCM_PREFIX)) {
    const webKey = await getOrCreateWebCryptoKey();
    if (!webKey) {
      throw new Error("Encrypted ledger integrity check failed");
    }
    const rest = envelope.slice(WEB_AES_GCM_PREFIX.length);
    const parts = rest.split(":");
    if (parts.length !== 2) {
      throw new Error("Malformed encrypted ledger envelope");
    }
    const iv = hexToBytes(parts[0]);
    const cipherBytes = base64ToBytes(parts[1]);
    if (iv.length !== 12) {
      throw new Error("Invalid envelope metadata");
    }
    try {
      const ivBuf = new Uint8Array(iv).buffer;
      const cipherBuf = new Uint8Array(cipherBytes).buffer;
      const plainBuf = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: ivBuf },
        webKey,
        cipherBuf
      );
      return bytesToUtf8(new Uint8Array(plainBuf));
    } catch {
      throw new Error("Encrypted ledger integrity check failed");
    }
  }

  if (!envelope.startsWith(ENVELOPE_PREFIX)) {
    throw new Error("Not an encrypted ledger envelope");
  }
  const rest = envelope.slice(ENVELOPE_PREFIX.length);
  const parts = rest.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted ledger envelope");
  }
  const [ivHex, tagHex, cipherB64] = parts;
  const iv = hexToBytes(ivHex);
  const providedTag = hexToBytes(tagHex);
  const cipherBytes = base64ToBytes(cipherB64);

  if (iv.length !== 16 || providedTag.length !== 32) {
    throw new Error("Invalid envelope metadata");
  }

  const keyHex = masterKeyHexOverride || (await getOrCreateMasterKeyHex());
  const masterKey = hexToBytes(keyHex);

  const encKey = sha256Bytes(concatBytes(masterKey, utf8ToBytes("enc"), iv));
  const macKey = sha256Bytes(concatBytes(masterKey, utf8ToBytes("mac"), iv));

  const expectedTag = hmacSha256(
    macKey,
    concatBytes(utf8ToBytes(ENVELOPE_PREFIX), iv, cipherBytes)
  );
  if (!constantTimeEqual(providedTag, expectedTag)) {
    throw new Error("Encrypted ledger integrity check failed");
  }

  const plainBytes = xorWithKeystream(cipherBytes, encKey);
  return bytesToUtf8(plainBytes);
}

export function isEncryptedLedgerEnvelope(raw: string | null | undefined): boolean {
  return (
    typeof raw === "string" &&
    (raw.startsWith(ENVELOPE_PREFIX) || raw.startsWith(WEB_AES_GCM_PREFIX))
  );
}

/**
 * Writes JSON ledger payload to AsyncStorage inside an authenticated encrypted envelope.
 * Serialized per key to prevent concurrent write races.
 */
export function writeSecureLedger(storageKey: string, payload: unknown): Promise<void> {
  return runSerializedForKey(storageKey, async () => {
    const json = typeof payload === "string" ? payload : JSON.stringify(payload);
    const encrypted = await encryptLedgerPayload(json);
    await AsyncStorage.setItem(storageKey, encrypted);
  });
}

/**
 * Reads a ledger payload from AsyncStorage, decrypting `enc:v1:` / `enc:v2:` envelopes and
 * transparently migrating legacy plaintext JSON records to encrypted storage.
 */
export async function readSecureLedger<T = Record<string, any>>(
  storageKey: string
): Promise<{ data: T | null; migrated: boolean }> {
  const raw = await AsyncStorage.getItem(storageKey);
  if (!raw) {
    return { data: null, migrated: false };
  }

  if (isEncryptedLedgerEnvelope(raw)) {
    const json = await decryptLedgerPayload(raw);
    return { data: JSON.parse(json) as T, migrated: false };
  }

  // Legacy plaintext JSON install: parse cleanly and migrate immediately to encrypted storage.
  const parsed = JSON.parse(raw) as T;
  try {
    await writeSecureLedger(storageKey, parsed);
  } catch {
    // Non-fatal: parsed data is still returned safely
  }
  return { data: parsed, migrated: true };
}

export async function clearAllSecureLedgerKeys(): Promise<void> {
  resetCachedSecureLedgerKeyForTests();

  if (Platform.OS !== "web") {
    try {
      const SecureStore = require("expo-secure-store");
      if (typeof SecureStore.deleteItemAsync === "function") {
        await SecureStore.deleteItemAsync(MASTER_KEY_STORE_NAME);
      }
    } catch {
      // Ignore unavailable SecureStore in tests
    }
  } else {
    try {
      await AsyncStorage.removeItem(WEB_KEY_STORAGE_NAME);
    } catch {
      // Ignore storage error
    }
    if (typeof globalThis.indexedDB !== "undefined") {
      try {
        const db = await openWebKeyDatabase();
        if (db) {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(WEB_IDB_STORE_NAME, "readwrite");
            tx.objectStore(WEB_IDB_STORE_NAME).delete(WEB_IDB_KEY_ID);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
            tx.onabort = () => resolve();
          });
          db.close();
        }
      } catch {
        // Ignore IndexedDB wipe errors
      }
    }
  }
}

export function resetCachedSecureLedgerKeyForTests() {
  cachedMasterKeyHex = null;
  pendingMasterKeyPromise = null;
  cachedWebCryptoKey = null;
  pendingWebCryptoKeyPromise = null;
}

