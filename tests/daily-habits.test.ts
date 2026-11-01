import {
  INITIAL_HABITS,
  HABITS_STORAGE_KEY,
  getTodayDateKey,
  FinancialHabit,
} from "../lib/dailyHabits";
import { DailyHabitChecklistCard } from "../components/DailyHabitChecklistCard";

describe("Feature 19: Interactive Habit Checklist with Haptic Checkmarks", () => {
  it("exports DailyHabitChecklistCard cleanly as a component", () => {
    expect(DailyHabitChecklistCard).toBeDefined();
    expect(typeof DailyHabitChecklistCard).toBe("function");
  });

  it("defines standard storage key for daily habits", () => {
    expect(HABITS_STORAGE_KEY).toBe("@financeos_daily_habits_state");
  });

  describe("Daily Habits Catalog", () => {
    it("contains 4 core daily financial discipline habits", () => {
      expect(INITIAL_HABITS.length).toBe(4);
      INITIAL_HABITS.forEach((h: FinancialHabit) => {
        expect(h.id).toBeDefined();
        expect(h.title.length).toBeGreaterThan(0);
        expect(h.subtitle.length).toBeGreaterThan(0);
        expect(h.xpReward).toBeGreaterThan(0);
        expect(h.completed).toBe(false);
      });
    });

    it("includes balance check, SMS verify, budget check, and invoices", () => {
      const ids = INITIAL_HABITS.map((h) => h.id);
      expect(ids).toContain("habit-balance");
      expect(ids).toContain("habit-sms");
      expect(ids).toContain("habit-budget");
      expect(ids).toContain("habit-receipts");
    });
  });

  describe("getTodayDateKey format", () => {
    it("returns ISO calendar date key in YYYY-MM-DD format", () => {
      const key = getTodayDateKey();
      expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});

