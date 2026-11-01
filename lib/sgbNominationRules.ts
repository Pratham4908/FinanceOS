/**
 * Feature 193: Sovereign Gold Bond Nomination & Succession Inheritance Rules
 * Reference: RBI Government Securities Act 2006, Sovereign Gold Bond Scheme Guidelines.
 */

export interface SgbNominee {
  name: string;
  isMinor: boolean;
  guardianName?: string;
  percentageShare: number; // e.g. 50% or 100%
}

export interface SgbTransmissionInput {
  originalInvestorDeceased: boolean;
  unitsHeldGrams: number;
  currentGoldPricePerGram: number;
  nominees: SgbNominee[];
  hasSuccessionCertificateOrProbate: boolean; // Relevant if no nominees registered
}

export interface SgbTransmissionResult {
  isTransmissionValid: boolean;
  totalPercentageAllocated: number;
  isNomineeRegistrationCompliant: boolean;
  transmissionMethod: "NOMINATION_TRANSMISSION" | "SUCCESSION_LEGAL_HEIR" | "BLOCKED_PENDING_COURT_DOCS";
  transmittedValue: number;
  isTaxTriggeredOnInheritance: boolean; // Inheritance is NEVER taxable under Sec 47(iii)
  nomineePayoutBreakdown: Array<{
    name: string;
    sharePercentage: number;
    unitsTransmitted: number;
    marketValue: number;
    requiresGuardianConsent: boolean;
  }>;
  regulatoryGuidance: string;
}

export function evaluateSgbNominationTransmission(
  input: SgbTransmissionInput
): SgbTransmissionResult {
  const {
    originalInvestorDeceased,
    unitsHeldGrams,
    currentGoldPricePerGram,
    nominees,
    hasSuccessionCertificateOrProbate,
  } = input;

  const totalMarketVal = unitsHeldGrams * currentGoldPricePerGram;

  // Check nominee share sum
  const totalPercentage = nominees.reduce((acc, curr) => acc + curr.percentageShare, 0);
  const isNomineeCountValid = nominees.length <= 2; // SGB rules permit up to 2 nominees max
  const isNomineeCompliant = isNomineeCountValid && (nominees.length === 0 || totalPercentage === 100);

  // If investor is alive, this is just a nomination validity check
  if (!originalInvestorDeceased) {
    return {
      isTransmissionValid: isNomineeCompliant,
      totalPercentageAllocated: totalPercentage,
      isNomineeRegistrationCompliant: isNomineeCompliant,
      transmissionMethod: "NOMINATION_TRANSMISSION",
      transmittedValue: totalMarketVal,
      isTaxTriggeredOnInheritance: false,
      nomineePayoutBreakdown: nominees.map((n) => ({
        name: n.name,
        sharePercentage: n.percentageShare,
        unitsTransmitted: Number(((unitsHeldGrams * n.percentageShare) / 100).toFixed(2)),
        marketValue: Math.round((totalMarketVal * n.percentageShare) / 100),
        requiresGuardianConsent: n.isMinor && !n.guardianName,
      })),
      regulatoryGuidance: isNomineeCompliant
        ? "Nomination registered cleanly (max 2 nominees, 100% total allocation)."
        : "Invalid nomination: SGB scheme allows maximum 2 nominees with exact 100% combined allocation.",
    };
  }

  // If deceased and valid nominees present
  if (nominees.length > 0 && isNomineeCompliant) {
    return {
      isTransmissionValid: true,
      totalPercentageAllocated: totalPercentage,
      isNomineeRegistrationCompliant: true,
      transmissionMethod: "NOMINATION_TRANSMISSION",
      transmittedValue: totalMarketVal,
      isTaxTriggeredOnInheritance: false, // Under Section 47(iii), transfer under a will or inheritance is exempt from Capital Gains
      nomineePayoutBreakdown: nominees.map((n) => ({
        name: n.name,
        sharePercentage: n.percentageShare,
        unitsTransmitted: Number(((unitsHeldGrams * n.percentageShare) / 100).toFixed(2)),
        marketValue: Math.round((totalMarketVal * n.percentageShare) / 100),
        requiresGuardianConsent: n.isMinor && !n.guardianName,
      })),
      regulatoryGuidance:
        "Transmission approved via valid nomination. Under Section 47(iii), transmission by inheritance incurs 0% capital gains tax.",
    };
  }

  // If deceased and NO nominees present -> Legal heirs require succession certificate or probate
  if (nominees.length === 0) {
    if (hasSuccessionCertificateOrProbate) {
      return {
        isTransmissionValid: true,
        totalPercentageAllocated: 100,
        isNomineeRegistrationCompliant: false,
        transmissionMethod: "SUCCESSION_LEGAL_HEIR",
        transmittedValue: totalMarketVal,
        isTaxTriggeredOnInheritance: false,
        nomineePayoutBreakdown: [
          {
            name: "Court Appointed Legal Heir(s)",
            sharePercentage: 100,
            unitsTransmitted: unitsHeldGrams,
            marketValue: totalMarketVal,
            requiresGuardianConsent: false,
          },
        ],
        regulatoryGuidance:
          "Transmission authorized to legal heirs based on succession certificate / letters of administration.",
      };
    }

    return {
      isTransmissionValid: false,
      totalPercentageAllocated: 0,
      isNomineeRegistrationCompliant: false,
      transmissionMethod: "BLOCKED_PENDING_COURT_DOCS",
      transmittedValue: 0,
      isTaxTriggeredOnInheritance: false,
      nomineePayoutBreakdown: [],
      regulatoryGuidance:
        "Transmission blocked: No nomination exists on record. Succession certificate or probate required from competent civil court.",
    };
  }

  // Invalid nominee configuration (e.g. >2 nominees or percentage != 100)
  return {
    isTransmissionValid: false,
    totalPercentageAllocated: totalPercentage,
    isNomineeRegistrationCompliant: false,
    transmissionMethod: "BLOCKED_PENDING_COURT_DOCS",
    transmittedValue: 0,
    isTaxTriggeredOnInheritance: false,
    nomineePayoutBreakdown: [],
    regulatoryGuidance:
      "Transmission rejected: Nomination configuration is invalid (maximum 2 nominees allowed summing to exactly 100%).",
  };
}
