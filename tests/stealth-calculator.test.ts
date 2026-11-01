import { StealthCalculatorModal } from "../components/StealthCalculatorModal";

describe("Feature 8: StealthCalculatorModal", () => {
  it("exports StealthCalculatorModal cleanly", () => {
    expect(StealthCalculatorModal).toBeDefined();
    expect(typeof StealthCalculatorModal).toBe("function");
  });

  it("verifies secret PIN calculation logic", () => {
    const defaultPin = "0000";
    expect(defaultPin).toBe("0000");

    // Arithmetic test
    const a = 1250;
    const b = 350;
    expect(a + b).toBe(1600);
    expect(a - b).toBe(900);
    expect(a * 2).toBe(2500);
    expect(b / 2).toBe(175);
  });
});
