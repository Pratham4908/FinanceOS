import {
  TROPHY_BADGES,
  BADGES_STORAGE_KEY,
  TrophyBadge,
} from "../lib/badges";
import { BadgeShowcaseShelf } from "../components/BadgeShowcaseShelf";

describe("Feature 20: Badge Showcase Shelf", () => {
  it("exports BadgeShowcaseShelf cleanly as a component", () => {
    expect(BadgeShowcaseShelf).toBeDefined();
    expect(typeof BadgeShowcaseShelf).toBe("function");
  });

  it("defines standard storage key for unlocked badges", () => {
    expect(BADGES_STORAGE_KEY).toBe("@financeos_trophy_badges:v2");
  });

  describe("Trophy Badge Catalog", () => {
    it("contains 6 collectible badges with complete metadata", () => {
      expect(TROPHY_BADGES.length).toBe(6);
      TROPHY_BADGES.forEach((b: TrophyBadge) => {
        expect(b.id).toBeDefined();
        expect(b.title.length).toBeGreaterThan(0);
        expect(b.subtitle.length).toBeGreaterThan(0);
        expect(b.criteria.length).toBeGreaterThan(0);
        expect(b.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(["bronze", "silver", "gold", "diamond"]).toContain(b.tier);
      });
    });

    it("verifies unlock state distribution", () => {
      const unlocked = TROPHY_BADGES.filter((b) => b.isUnlocked);
      const locked = TROPHY_BADGES.filter((b) => !b.isUnlocked);
      expect(unlocked).toHaveLength(0);
      expect(locked).toHaveLength(TROPHY_BADGES.length);
    });
  });
});

