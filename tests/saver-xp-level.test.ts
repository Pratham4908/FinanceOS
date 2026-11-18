import {
  SAVER_RANKS,
  XP_STORAGE_KEY,
  calculateRank,
  SaverRankTier,
} from "../lib/xpLevelSystem";
import { SaverLevelUpModal } from "../components/SaverLevelUpModal";
import { SaverXpPill } from "../components/SaverXpPill";

describe("Feature 18: Saver Level Up XP System", () => {
  it("exports SaverLevelUpModal and SaverXpPill cleanly as components", () => {
    expect(SaverLevelUpModal).toBeDefined();
    expect(typeof SaverLevelUpModal).toBe("function");
    expect(SaverXpPill).toBeDefined();
    expect(typeof SaverXpPill).toBe("function");
  });

  it("defines standard storage key for XP profile", () => {
    expect(XP_STORAGE_KEY).toBe("@financeos_user_xp_profile:v2");
  });

  describe("Rank Tiers Hierarchy", () => {
    it("contains 5 progression ranks with monotonically increasing thresholds", () => {
      expect(SAVER_RANKS.length).toBe(5);
      for (let i = 0; i < SAVER_RANKS.length; i++) {
        const tier = SAVER_RANKS[i];
        expect(tier.level).toBe(i + 1);
        expect(tier.name.length).toBeGreaterThan(0);
        expect(tier.perks.length).toBeGreaterThan(0);
        expect(tier.color).toMatch(/^#[0-9A-Fa-f]{6}$/);

        if (i > 0) {
          expect(tier.minXp).toBeGreaterThan(SAVER_RANKS[i - 1].minXp);
        }
      }
    });

    it("verifies calculateRank boundaries", () => {
      expect(calculateRank(0).name).toBe("Novice Saver");
      expect(calculateRank(499).name).toBe("Novice Saver");
      expect(calculateRank(500).name).toBe("Disciplined Builder");
      expect(calculateRank(1499).name).toBe("Disciplined Builder");
      expect(calculateRank(1500).name).toBe("Capital Allocator");
      expect(calculateRank(3499).name).toBe("Capital Allocator");
      expect(calculateRank(3500).name).toBe("Sovereign Strategist");
      expect(calculateRank(6999).name).toBe("Sovereign Strategist");
      expect(calculateRank(7000).name).toBe("Wealth Architect");
      expect(calculateRank(25000).name).toBe("Wealth Architect");
    });
  });
});

