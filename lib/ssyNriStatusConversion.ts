/**
 * Feature 219: Sukanya Samriddhi Yojana (SSY) NRI Status Loss & Automatic POSA Rate Conversion
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 13, Ministry of Finance.
 */

export interface SsyNriStatusInput {
  currentAccountBalance: number;
  hasGirlOrGuardianBecomeNriOrChangedCitizenship: boolean;
  monthsSinceStatusChange: number;
  normalSsyRatePercent?: number; // 8.2% p.a.
  posaSavingsRatePercent?: number; // 4.0% p.a.
}

export interface SsyNriStatusResult {
  isAccountDeemedClosed: boolean;
  isStatusCompliant: boolean;
  effectiveInterestRatePercent: number;
  interestAccruedPostChange: number;
  finalRedeemableAmount: number;
  forfeitedInterestAmount: number;
  actionRequired: string;
}

export function evaluateSsyNriStatusConversion(input: SsyNriStatusInput): SsyNriStatusResult {
  const {
    currentAccountBalance,
    hasGirlOrGuardianBecomeNriOrChangedCitizenship,
    monthsSinceStatusChange,
    normalSsyRatePercent = 8.2,
    posaSavingsRatePercent = 4.0,
  } = input;

  // Rule 13: In the event of change of citizenship or resident status of the account holder to Non-Resident (NRI),
  // intimation must be given within 1 month. The account shall be deemed to be closed from the date of such change
  // and no interest shall accrue from the date of change of citizenship/status, or interest shall be paid at POSA rate (4% p.a.)
  if (!hasGirlOrGuardianBecomeNriOrChangedCitizenship) {
    return {
      isAccountDeemedClosed: false,
      isStatusCompliant: true,
      effectiveInterestRatePercent: normalSsyRatePercent,
      interestAccruedPostChange: Math.round(
        currentAccountBalance * (normalSsyRatePercent / 100) * (monthsSinceStatusChange / 12)
      ),
      finalRedeemableAmount: currentAccountBalance,
      forfeitedInterestAmount: 0,
      actionRequired: "Account fully active. Resident Indian status intact, earning 8.2% p.a. tax-free sovereign yield.",
    };
  }

  // Under Rule 13, interest after status change is downgraded to POSA rate (4.0% p.a.) or account deemed closed
  const yearsFraction = monthsSinceStatusChange / 12;
  const posaInterest = Math.round(currentAccountBalance * (posaSavingsRatePercent / 100) * yearsFraction);
  const potentialSsyInterest = Math.round(currentAccountBalance * (normalSsyRatePercent / 100) * yearsFraction);
  const forfeited = potentialSsyInterest - posaInterest;

  return {
    isAccountDeemedClosed: true,
    isStatusCompliant: false,
    effectiveInterestRatePercent: posaSavingsRatePercent,
    interestAccruedPostChange: posaInterest,
    finalRedeemableAmount: currentAccountBalance + posaInterest,
    forfeitedInterestAmount: forfeited,
    actionRequired: `STATUTORY CLOSURE REQUIRED: Under SSY Rule 13, conversion to NRI status mandates deemed account closure. Sovereign 8.2% rate terminated; yield downgraded to POSA 4.0% simple interest (₹${forfeited.toLocaleString()} interest forfeited). Immediate withdrawal must be processed.`,
  };
}

