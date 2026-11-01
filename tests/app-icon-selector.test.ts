import { APP_ICONS, APP_ICON_STORAGE_KEY, AppIconId } from "../constants/appIcons";
import { AppIconSelectorModal } from "../components/AppIconSelectorModal";

describe("Feature 14: Custom App Icon Switcher", () => {
  it("exports AppIconSelectorModal cleanly as a component", () => {
    expect(AppIconSelectorModal).toBeDefined();
    expect(typeof AppIconSelectorModal).toBe("function");
  });

  it("defines the standard storage key for custom app icon", () => {
    expect(APP_ICON_STORAGE_KEY).toBe("@financeos_custom_app_icon");
  });

  describe("Icon Catalog", () => {
    const iconIds: AppIconId[] = [
      "emerald",
      "obsidian",
      "aurum",
      "cyber",
      "amethyst",
      "monochrome",
    ];

    it("includes all 6 bespoke luxury app icons", () => {
      iconIds.forEach((id) => {
        expect(APP_ICONS[id]).toBeDefined();
        const icon = APP_ICONS[id];
        expect(icon.id).toBe(id);
        expect(icon.name.length).toBeGreaterThan(0);
        expect(icon.subtitle.length).toBeGreaterThan(0);
        expect(icon.tag.length).toBeGreaterThan(0);
        expect(icon.primaryColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(icon.gradient.length).toBe(2);
      });
    });

    it("verifies default icon is Emerald Sovereign with gold monogram", () => {
      const def = APP_ICONS.emerald;
      expect(def.name).toBe("Emerald Sovereign");
      expect(def.tag).toBe("DEFAULT");
      expect(def.letterColor).toBe("#FBBF24");
    });

    it("verifies Obsidian Titanium stealth icon parameters", () => {
      const obsidian = APP_ICONS.obsidian;
      expect(obsidian.name).toBe("Obsidian Titanium");
      expect(obsidian.tag).toBe("STEALTH");
    });
  });
});

