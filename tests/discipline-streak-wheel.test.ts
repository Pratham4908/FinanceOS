import {
  STREAK_WHEEL_SEGMENTS,
  STREAK_STORAGE_KEY,
  canSpinToday,
} from "../lib/streakWheel";
import { DisciplineStreakWheelModal } from "../components/DisciplineStreakWheelModal";
import { StreakWheelPill } from "../components/StreakWheelPill";

describe("Feature 16: Daily Financial Discipline Streak Wheel", () => {
  it("exports DisciplineStreakWheelModal and StreakWheelPill cleanly", () => {
    expect(DisciplineStreakWheelModal).toBeDefined();
    expect(typeof DisciplineStreakWheelModal).toBe("function");
    expect(StreakWheelPill).toBeDefined();
    expect(typeof StreakWheelPill).toBe("function");
  });

  it("defines standard streak storage key", () => {
    expect(STREAK_STORAGE_KEY).toBe("@financeos_streak_data");
  });

  it("contains balanced streak wheel reward segments", () => {
    expect(STREAK_WHEEL_SEGMENTS.length).toBe(6);
    STREAK_WHEEL_SEGMENTS.forEach((seg) => {
      expect(seg.id).toBeDefined();
      expect(seg.label.length).toBeGreaterThan(0);
      expect(seg.value.length).toBeGreaterThan(0);
      expect(seg.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(["xp", "shield", "multiplier", "insight", "badge"]).toContain(seg.rewardType);
    });
  });

  describe("canSpinToday logic", () => {
    it("permits spin if never spun before (timestamp 0)", () => {
      expect(canSpinToday(0)).toBe(true);
    });

    it("forbids multiple spins on the exact same calendar day", () => {
      const now = Date.now();
      expect(canSpinToday(now)).toBe(false);
    });

    it("permits spin if last spin was yesterday", () => {
      const yesterday = Date.now() - 25 * 60 * 60 * 1000;
      expect(canSpinToday(yesterday)).toBe(true);
    });
  });
});

