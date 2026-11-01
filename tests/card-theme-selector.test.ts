import {
  CARD_THEMES,
  CardThemeId,
  CardThemeSelectorModal,
} from "../components/CardThemeSelectorModal";

describe("Feature 11: CardThemeSelectorModal & Theme Palette System", () => {
  it("exports CardThemeSelectorModal cleanly as a component", () => {
    expect(CardThemeSelectorModal).toBeDefined();
    expect(typeof CardThemeSelectorModal).toBe("function");
  });

  it("provides 6 luxury card themes with required styling attributes", () => {
    const themeIds: CardThemeId[] = [
      "emerald",
      "titanium",
      "gold",
      "amethyst",
      "cyber",
      "rosegold",
    ];

    expect(Object.keys(CARD_THEMES)).toEqual(expect.arrayContaining(themeIds));

    themeIds.forEach((id) => {
      const theme = CARD_THEMES[id];
      expect(theme).toBeDefined();
      expect(theme.name).toBeTruthy();
      expect(theme.primaryColor).toMatch(/^#/);
      expect(theme.secondaryColor).toMatch(/^#/);
      expect(theme.borderColor).toBeTruthy();
      expect(theme.chipColor).toMatch(/^#/);
    });
  });

  it("contains unique visual identities for each theme", () => {
    const emerald = CARD_THEMES.emerald;
    const titanium = CARD_THEMES.titanium;
    const amethyst = CARD_THEMES.amethyst;
    const cyber = CARD_THEMES.cyber;
    const rosegold = CARD_THEMES.rosegold;

    expect(emerald.primaryColor).not.toBe(titanium.primaryColor);
    expect(amethyst.primaryColor).not.toBe(cyber.primaryColor);
    expect(rosegold.primaryColor).not.toBe(emerald.primaryColor);
  });
});

