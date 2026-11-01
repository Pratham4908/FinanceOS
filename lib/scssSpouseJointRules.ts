/**
 * Feature 196: Post Office Senior Citizen Savings Scheme (SCSS) Joint Account with Spouse Only Rule
 * Reference: Senior Citizens Savings Scheme Rules 2019, Rule 3(2), Ministry of Finance.
 */

export type ScssJointRelationship =
  | "SPOUSE"
  | "SON_DAUGHTER"
  | "PARENT"
  | "SIBLING"
  | "OTHER_RELATIVE_OR_FRIEND";

export interface ScssJointAccountInput {
  primaryHolderAge: number; // Must be >= 60 (or >= 55 for VRS retirees)
  isPrimaryHolderVrs: boolean;
  jointHolderAge: number;
  jointHolderRelationship: ScssJointRelationship;
  primaryDepositAmount: number; // Max ₹30,00,000
  spouseSeparateDepositAmount?: number; // Max ₹30,00,000 if spouse independently eligible
  isSpouseIndependentlyEligible?: boolean;
}

export interface ScssJointAccountResult {
  isJointAccountPermitted: boolean;
  isPrimaryHolderEligible: boolean;
  jointRelationshipValid: boolean;
  maxCombinedHouseholdLimit: number; // Up to ₹60 Lakhs if spouse also qualifies
  statutoryLimitApplied: number;
  totalDepositAccepted: number;
  excessDepositBlocked: number;
  interestPayeeDesignation: "PRIMARY_HOLDER_ONLY" | "PROPORTIONATE" | "REJECTED";
  quarterlyInterestEstimate: number; // 8.2% p.a.
  regulatoryNotice: string;
}

const SCSS_INDIVIDUAL_MAX_LIMIT = 3000000; // ₹30 Lakhs post Budget 2023

export function evaluateScssJointAccount(input: ScssJointAccountInput): ScssJointAccountResult {
  const {
    primaryHolderAge,
    isPrimaryHolderVrs,
    jointHolderRelationship,
    primaryDepositAmount,
    spouseSeparateDepositAmount = 0,
    isSpouseIndependentlyEligible = false,
  } = input;

  // Rule 1: Primary holder eligibility (>= 60 years or >= 55 for VRS)
  const isPrimaryEligible = primaryHolderAge >= 60 || (isPrimaryHolderVrs && primaryHolderAge >= 55);

  // Rule 2: Joint account in SCSS can ONLY be opened with SPOUSE! No other relative/person allowed.
  const isJointRelationshipValid = jointHolderRelationship === "SPOUSE";

  if (!isPrimaryEligible) {
    return {
      isJointAccountPermitted: false,
      isPrimaryHolderEligible: false,
      jointRelationshipValid: isJointRelationshipValid,
      maxCombinedHouseholdLimit: 0,
      statutoryLimitApplied: 0,
      totalDepositAccepted: 0,
      excessDepositBlocked: primaryDepositAmount + spouseSeparateDepositAmount,
      interestPayeeDesignation: "REJECTED",
      quarterlyInterestEstimate: 0,
      regulatoryNotice:
        "Primary account holder does not meet minimum age criteria (60+ years or 55+ with VRS).",
    };
  }

  if (!isJointRelationshipValid) {
    return {
      isJointAccountPermitted: false,
      isPrimaryHolderEligible: true,
      jointRelationshipValid: false,
      maxCombinedHouseholdLimit: SCSS_INDIVIDUAL_MAX_LIMIT,
      statutoryLimitApplied: SCSS_INDIVIDUAL_MAX_LIMIT,
      totalDepositAccepted: 0,
      excessDepositBlocked: primaryDepositAmount,
      interestPayeeDesignation: "REJECTED",
      quarterlyInterestEstimate: 0,
      regulatoryNotice:
        "SCSS Rules 2019 strictly prohibit joint accounts with anyone other than the legally wedded SPOUSE. Joint account with children, siblings, or parents is barred.",
    };
  }

  // Under SCSS Rule 3(2), in a joint account with spouse, the entire deposit is treated as belonging to the first holder.
  // Age of spouse does not matter for joint account holding!
  // If spouse is independently eligible (>= 60 years), spouse can open an independent SCSS up to ₹30 Lakhs, making combined household limit ₹60 Lakhs!
  const maxCombinedHousehold = isSpouseIndependentlyEligible
    ? SCSS_INDIVIDUAL_MAX_LIMIT * 2
    : SCSS_INDIVIDUAL_MAX_LIMIT;

  const acceptedPrimary = Math.min(primaryDepositAmount, SCSS_INDIVIDUAL_MAX_LIMIT);
  const acceptedSpouse = isSpouseIndependentlyEligible
    ? Math.min(spouseSeparateDepositAmount, SCSS_INDIVIDUAL_MAX_LIMIT)
    : 0;

  const totalAccepted = acceptedPrimary + acceptedSpouse;
  const totalRequested = primaryDepositAmount + spouseSeparateDepositAmount;
  const excessBlocked = Math.max(0, totalRequested - totalAccepted);

  // Interest at 8.2% p.a. paid quarterly: (Deposit * 8.2% / 4)
  const quarterlyInterest = Math.round((totalAccepted * 0.082) / 4);

  return {
    isJointAccountPermitted: true,
    isPrimaryHolderEligible: true,
    jointRelationshipValid: true,
    maxCombinedHouseholdLimit: maxCombinedHousehold,
    statutoryLimitApplied: maxCombinedHousehold,
    totalDepositAccepted: totalAccepted,
    excessDepositBlocked: excessBlocked,
    interestPayeeDesignation: "PRIMARY_HOLDER_ONLY",
    quarterlyInterestEstimate: quarterlyInterest,
    regulatoryNotice: `Joint account with spouse approved. Age of spouse is exempt from 60y rule for joint holding. Entire quarterly interest credited to 1st holder's bank. ${
      isSpouseIndependentlyEligible
        ? `Dual-account strategy unlocked ₹60 Lakhs household limit!`
        : `Spouse not independently eligible for separate ₹30L account.`
    }`,
  };
}
