import {
  maskCurrency,
  shouldTriggerPeepBlind,
} from "../lib/stealthShutter";

describe("Feature 35: Privacy Stealth Peep-Hider & Screen Blind", () => {
  it("masks currency amounts with dots asterisk by default", () => {
    expect(maskCurrency(45000)).toBe("₹ ••••••");
  });

  it("masks currency with classified redacted tag", () => {
    expect(maskCurrency(150000, "redacted")).toBe("₹ [CLASSIFIED]");
  });

  it("scrambles currency with uniform digits for size mimicry", () => {
    const scrambled = maskCurrency(12450, "scramble");
    expect(scrambled).toContain("8");
    expect(scrambled).not.toContain("12450");
  });

  it("triggers peep blind on extreme device tilt angles", () => {
    expect(shouldTriggerPeepBlind(55, 45)).toBe(true);
    expect(shouldTriggerPeepBlind(-50, 45)).toBe(true);
    expect(shouldTriggerPeepBlind(15, 45)).toBe(false);
  });
});

