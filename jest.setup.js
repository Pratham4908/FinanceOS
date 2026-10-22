import mockAsyncStorage from "@react-native-async-storage/async-storage/jest/async-storage-mock";

jest.mock("@react-native-async-storage/async-storage", () => mockAsyncStorage);

try {
  const ws = require("ws");
  if (typeof global.WebSocket === "undefined") {
    global.WebSocket = ws;
  }
} catch {
  // Ignore if ws cannot be loaded
}
