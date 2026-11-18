import {
  INITIAL_SCRATCH_CARDS,
  SCRATCH_CARDS_STORAGE_KEY,
  MysteryCard,
} from "../lib/scratchCards";
import { MysteryScratchCardModal } from "../components/MysteryScratchCardModal";
import { ScratchCardPill } from "../components/ScratchCardPill";

describe("Feature 17: Mystery Milestone Scratch Cards", () => {
  it("exports MysteryScratchCardModal and ScratchCardPill cleanly as components", () => {
    expect(MysteryScratchCardModal).toBeDefined();
    expect(typeof MysteryScratchCardModal).toBe("function");
    expect(ScratchCardPill).toBeDefined();
    expect(typeof ScratchCardPill).toBe("function");
  });

  it("defines standard scratch card storage key", () => {
    expect(SCRATCH_CARDS_STORAGE_KEY).toBe("@financeos_mystery_scratch_cards:v2");
  });

  describe("Mystery Scratch Card Catalog", () => {
    it("contains initial set of 4 cards with complete metadata", () => {
      expect(INITIAL_SCRATCH_CARDS.length).toBe(4);
      INITIAL_SCRATCH_CARDS.forEach((card: MysteryCard) => {
        expect(card.id).toBeDefined();
        expect(card.title.length).toBeGreaterThan(0);
        expect(card.description.length).toBeGreaterThan(0);
        expect(card.rewardValue.length).toBeGreaterThan(0);
        expect(card.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(["wealth_tip", "perk", "milestone", "shield"]).toContain(card.category);
        expect(card.isScratched).toBe(false);
      });
    });

    it("includes diverse financial disciplines across categories", () => {
      const categories = INITIAL_SCRATCH_CARDS.map((c) => c.category);
      expect(categories).toContain("wealth_tip");
      expect(categories).toContain("milestone");
      expect(categories.every((category) => ["wealth_tip", "milestone"].includes(category))).toBe(true);
    });
  });
});

