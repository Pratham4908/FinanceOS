export type MaskMode = "asterisk" | "scramble" | "redacted";

export function maskCurrency(
  amount: number,
  mode: MaskMode = "asterisk"
): string {
  const formatted = Math.round(amount).toLocaleString("en-IN");

  switch (mode) {
    case "asterisk":
      return "₹ ••••••";
    case "scramble":
      // Generates equal length pseudo-scrambled noise
      return `₹ ${formatted.replace(/\d/g, "8")}`;
    case "redacted":
    default:
      return "₹ [CLASSIFIED]";
  }
}

export function shouldTriggerPeepBlind(tiltDegrees: number, threshold: number = 45): boolean {
  return Math.abs(tiltDegrees) > threshold;
}

