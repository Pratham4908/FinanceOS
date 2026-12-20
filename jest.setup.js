import mockAsyncStorage from "@react-native-async-storage/async-storage/jest/async-storage-mock";
import mockNetInfo from "@react-native-community/netinfo/jest/netinfo-mock";

jest.mock("@react-native-async-storage/async-storage", () => mockAsyncStorage);
jest.mock("@react-native-community/netinfo", () => mockNetInfo);

try {
  const ws = require("ws");
  if (typeof global.WebSocket === "undefined") {
    global.WebSocket = ws;
  }
} catch {
  // Ignore if ws cannot be loaded
}
