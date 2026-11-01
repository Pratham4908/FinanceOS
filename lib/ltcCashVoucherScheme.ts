export interface LtcVoucherInput {
  numberOfFamilyMembers: number; // Maximum 4 eligible family members
  travelClassEntitlement?: 'ECONOMY_AIR' | 'TRAIN_FIRST_CLASS' | 'OTHER_RAIL';
  actualGstSpendingInr: number; // Spending on goods/services attracting 12%+ GST
  isDigitalPaymentMode: boolean; // Cash payments are STRICTLY barred!
  hasValidGstInvoice: boolean;
  taxSlabRatePct?: number; // e.g. 30%
}

export interface LtcVoucherReport {
  deemedFarePerPersonInr: number; // e.g. ₹36,000 for air
  totalDeemedFareInr: number;
  mandatorySpendingThresholdInr: number; // 3x deemed fare
  actualEligibleSpendingInr: number;
  exemptionClaimableInr: number; // 1/3rd of actual spending, capped at total deemed fare
  isFullyExempt: boolean;
  taxSavedInr: number;
  complianceValidation: {
    digitalPaymentValid: boolean;
    gstInvoiceValid: boolean;
    threeXRatioSatisfied: boolean;
  };
  advisory: string;
}

export const LTC_DEEMED_FARE_AIR_INR = 36000;
export const LTC_DEEMED_FARE_TRAIN_INR = 20000;
export const LTC_DEEMED_FARE_OTHER_INR = 6000;

/**
 * Calculates Section 10(5) LTC Cash Voucher Scheme tax exemption.
 * Under CBDT rules:
 * 1. Deemed fare is ₹36,000 per person (for air entitlement).
 * 2. Employee must spend 3 TIMES the deemed fare on items attracting >= 12% GST.
 * 3. Payment must be 100% digital (card, UPI, net banking).
 */
export function calculateLtcCashVoucherExemption(input: LtcVoucherInput): LtcVoucherReport {
  const members = Math.min(4, Math.max(1, input.numberOfFamilyMembers));
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  let farePerPerson = LTC_DEEMED_FARE_AIR_INR;
  if (input.travelClassEntitlement === 'TRAIN_FIRST_CLASS') {
    farePerPerson = LTC_DEEMED_FARE_TRAIN_INR;
  } else if (input.travelClassEntitlement === 'OTHER_RAIL') {
    farePerPerson = LTC_DEEMED_FARE_OTHER_INR;
  }

  const totalDeemedFare = members * farePerPerson;
  const mandatorySpend = totalDeemedFare * 3;

  if (!input.isDigitalPaymentMode || !input.hasValidGstInvoice) {
    return {
      deemedFarePerPersonInr: farePerPerson,
      totalDeemedFareInr: totalDeemedFare,
      mandatorySpendingThresholdInr: mandatorySpend,
      actualEligibleSpendingInr: 0,
      exemptionClaimableInr: 0,
      isFullyExempt: false,
      taxSavedInr: 0,
      complianceValidation: {
        digitalPaymentValid: input.isDigitalPaymentMode,
        gstInvoiceValid: input.hasValidGstInvoice,
        threeXRatioSatisfied: false,
      },
      advisory: 'Disqualified: LTC Cash Voucher requires 100% digital payment and valid GST invoice bearing >= 12% tax rate.',
    };
  }

  const actualSpend = Math.max(0, input.actualGstSpendingInr);
  // Exemption is 1/3rd of the money spent, capped at total deemed fare
  const exemption = Math.min(totalDeemedFare, Math.round(actualSpend / 3));
  const isFullyExempt = exemption === totalDeemedFare;
  const taxSaved = Math.round(exemption * slabRate);

  return {
    deemedFarePerPersonInr: farePerPerson,
    totalDeemedFareInr: totalDeemedFare,
    mandatorySpendingThresholdInr: mandatorySpend,
    actualEligibleSpendingInr: actualSpend,
    exemptionClaimableInr: exemption,
    isFullyExempt,
    taxSavedInr: taxSaved,
    complianceValidation: {
      digitalPaymentValid: true,
      gstInvoiceValid: true,
      threeXRatioSatisfied: actualSpend >= mandatorySpend,
    },
    advisory: isFullyExempt
      ? `100% Deemed fare exemption of ₹${totalDeemedFare.toLocaleString('en-IN')} achieved! Tax saved: ₹${taxSaved.toLocaleString('en-IN')}.`
      : `Partial exemption: Spend ₹${(mandatorySpend - actualSpend).toLocaleString('en-IN')} more on 12%+ GST items to unlock remaining ₹${(totalDeemedFare - exemption).toLocaleString('en-IN')} tax-free quota.`,
  };
}

