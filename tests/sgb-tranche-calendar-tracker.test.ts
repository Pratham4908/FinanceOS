import { lookupSgbTrancheStatus, SGB_TRANCHE_REGISTRY } from "../lib/sgbTrancheCalendarTracker";

describe("SGB Tranche-Specific RBI Calendar Tracker (Feature 224)", () => {
  it("should detect fully matured tranche for 2015-16 Series I as of late 2024", () => {
    const res = lookupSgbTrancheStatus("2015-16 Series I", "2024-11-01");
    expect(res).not.toBeNull();
    expect(res?.lifecyclePhase).toBe("FULLY_MATURED_CLOSED");
    expect(res?.isFullyMatured).toBe(true);
    expect(res?.originalPrice).toBe(2684);
  });

  it("should detect active RBI premature exit window for 2018-19 Series I", () => {
    const res = lookupSgbTrancheStatus("IN0020180017", "2024-11-01");
    expect(res).not.toBeNull();
    expect(res?.lifecyclePhase).toBe("RBI_EARLY_EXIT_WINDOW_OPEN");
    expect(res?.isPastFifthYearWindow).toBe(true);
    expect(res?.isFullyMatured).toBe(false);
  });

  it("should detect under-5-years primary lock for 2023-24 Series I", () => {
    const res = lookupSgbTrancheStatus("2023-24 Series I", "2024-11-01");
    expect(res).not.toBeNull();
    expect(res?.lifecyclePhase).toBe("PRIMARY_LOCK_UNDER_5_YRS");
    expect(res?.isPastFifthYearWindow).toBe(false);
    expect(res?.fifthYearExitDate).toBe("2028-06-27");
  });

  it("should return null for unknown tranche", () => {
    const res = lookupSgbTrancheStatus("UNKNOWN_SERIES");
    expect(res).toBeNull();
  });
});

