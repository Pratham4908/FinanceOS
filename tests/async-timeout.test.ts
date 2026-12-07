import { describe, expect, it, jest } from "@jest/globals";
import { withTimeout } from "../lib/asyncTimeout";

describe("startup timeout", () => {
  it("returns an operation that completes before its deadline", async () => {
    await expect(withTimeout(Promise.resolve("ready"), 1000, "timed out")).resolves.toBe("ready");
  });

  it("fails a stuck startup operation with a recoverable timeout", async () => {
    jest.useFakeTimers();
    try {
      const pending = withTimeout(new Promise<string>(() => {}), 1000, "session check timed out");
      jest.advanceTimersByTime(1000);
      await expect(pending).rejects.toThrow("session check timed out");
    } finally {
      jest.useRealTimers();
    }
  });
});
