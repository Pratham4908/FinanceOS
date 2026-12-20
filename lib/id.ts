export function createId(): string {
  const bytes = new Uint8Array(16);

  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    let loaded = false;
    try {
      const ExpoCrypto = require("expo-crypto");
      if (typeof ExpoCrypto.getRandomBytes === "function") {
        const rand = ExpoCrypto.getRandomBytes(16);
        bytes.set(rand);
        loaded = true;
      } else if (typeof ExpoCrypto.randomUUID === "function") {
        return ExpoCrypto.randomUUID();
      }
    } catch {
      // Fallback handled below when running in restricted mocks
    }
    if (!loaded) {
      for (let i = 0; i < 16; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
