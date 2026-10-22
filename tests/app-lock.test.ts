import {
  normalizeAutoLockDelay,
  shouldAutoLockAfterBackground,
} from "../lib/appLock";

describe("FinanceOS background auto-lock", () => {
  it("normalizes unsupported saved delays to the five-minute default", () => {
    expect(normalizeAutoLockDelay(5)).toBe(5);
    expect(normalizeAutoLockDelay("5")).toBe(5);
    expect(normalizeAutoLockDelay(2)).toBe(5);
  });

  it("does not lock when app lock is disabled or no background time was recorded", () => {
    expect(shouldAutoLockAfterBackground(false, 1, 0, 60_000)).toBe(false);
    expect(shouldAutoLockAfterBackground(true, 1, null, 60_000)).toBe(false);
  });

  it("waits until the selected delay has elapsed", () => {
    expect(shouldAutoLockAfterBackground(true, 5, 10_000, 309_999)).toBe(false);
    expect(shouldAutoLockAfterBackground(true, 5, 10_000, 310_000)).toBe(true);
  });

  it("rejects negative elapsed time", () => {
    expect(shouldAutoLockAfterBackground(true, 1, 20_000, 19_999)).toBe(false);
  });
});
