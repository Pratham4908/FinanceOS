import {
  AMBIENT_MOODS,
  resolveTimeOfDay,
  AmbientMoodId,
} from "../constants/ambientTheme";
import { AmbientTimeThemeModal } from "../components/AmbientTimeThemeModal";
import { AmbientMoodPill } from "../components/AmbientMoodPill";

describe("Feature 13: Dynamic Time-of-Day Themes & Ambient Mood Shifter", () => {
  it("exports AmbientTimeThemeModal and AmbientMoodPill cleanly", () => {
    expect(AmbientTimeThemeModal).toBeDefined();
    expect(typeof AmbientTimeThemeModal).toBe("function");
    expect(AmbientMoodPill).toBeDefined();
    expect(typeof AmbientMoodPill).toBe("function");
  });

  describe("resolveTimeOfDay logic", () => {
    it("maps morning hours (05:00 - 11:59) to 'sunrise'", () => {
      expect(resolveTimeOfDay(5)).toBe("sunrise");
      expect(resolveTimeOfDay(8)).toBe("sunrise");
      expect(resolveTimeOfDay(11)).toBe("sunrise");
    });

    it("maps afternoon hours (12:00 - 17:59) to 'daylight'", () => {
      expect(resolveTimeOfDay(12)).toBe("daylight");
      expect(resolveTimeOfDay(14)).toBe("daylight");
      expect(resolveTimeOfDay(17)).toBe("daylight");
    });

    it("maps evening and night hours (18:00 - 04:59) to 'midnight'", () => {
      expect(resolveTimeOfDay(18)).toBe("midnight");
      expect(resolveTimeOfDay(21)).toBe("midnight");
      expect(resolveTimeOfDay(23)).toBe("midnight");
      expect(resolveTimeOfDay(0)).toBe("midnight");
      expect(resolveTimeOfDay(3)).toBe("midnight");
      expect(resolveTimeOfDay(4)).toBe("midnight");
    });
  });

  describe("Ambient Mood Configurations", () => {
    const moods: Array<keyof typeof AMBIENT_MOODS> = ["sunrise", "daylight", "midnight"];

    it("contains complete metadata for each mood preset", () => {
      moods.forEach((m) => {
        const config = AMBIENT_MOODS[m];
        expect(config.id).toBe(m);
        expect(config.name.length).toBeGreaterThan(0);
        expect(config.tagline.length).toBeGreaterThan(0);
        expect(config.primaryAccent).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(config.secondaryAccent).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(config.gradient.length).toBe(3);
        expect(["sunny", "leaf", "moon"]).toContain(config.icon);
      });
    });

    it("provides luxury color palettes", () => {
      expect(AMBIENT_MOODS.sunrise.primaryAccent).toBe("#F59E0B"); // Gold
      expect(AMBIENT_MOODS.daylight.primaryAccent).toBe("#10B981"); // Emerald
      expect(AMBIENT_MOODS.midnight.primaryAccent).toBe("#38BDF8"); // Cyan
    });
  });
});

