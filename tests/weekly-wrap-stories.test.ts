import { generateWeeklyWrap, WeeklyWrapData } from "../lib/weeklyWrapStories";

describe("Feature 25: Weekly Financial Wrap-Up Story Cards", () => {
  it("generates 4 default story slides with accurate metrics", () => {
    const wrap: WeeklyWrapData = generateWeeklyWrap({
      totalSpent: 15400,
      spentDiffPercent: -12,
      topCategory: "Food & Dining",
      topCategoryAmount: 5200,
      zeroSpendDays: 3,
      xpEarned: 450,
    });

    expect(wrap.slides.length).toBe(4);
    expect(wrap.disciplineGrade).toBe("A+");
    expect(wrap.totalSpent).toBe(15400);
    expect(wrap.zeroSpendDays).toBe(3);

    // Slide 1: Weekly pulse
    expect(wrap.slides[0].metric).toContain("15,400");
    expect(wrap.slides[0].highlight).toContain("Down 12%");

    // Slide 2: Category
    expect(wrap.slides[1].metric).toContain("5,200");
    expect(wrap.slides[1].metricLabel).toContain("Food & Dining");

    // Slide 3: Zero Spend
    expect(wrap.slides[2].metric).toBe("3 Days");

    // Slide 4: Level Up
    expect(wrap.slides[3].metric).toBe("+450 XP");
  });

  it("handles elevated spending week gracefully", () => {
    const wrap = generateWeeklyWrap({
      totalSpent: 32000,
      spentDiffPercent: 28,
    });

    expect(wrap.disciplineGrade).toBe("B");
    expect(wrap.slides[0].highlight).toContain("Up 28%");
    expect(wrap.slides[0].accentColor).toBe("#F59E0B");
  });
});

