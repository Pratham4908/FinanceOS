/**
 * Feature 275: Public Provident Fund (PPF) Transfer of Account between Post Office and Banks (Rule 12)
 * Reference: Public Provident Fund Scheme 2019, Rule 12; MOF Notification G.S.R. 915(E).
 */

export interface PpfTransferInput {
  standingBalanceAmount: number; // e.g. ₹6,50,000
  originalAccountOpeningYear: number; // e.g. 2018
  currentYear: number; // e.g. 2024
  originInstitution: 'POST_OFFICE' | 'PUBLIC_SECTOR_BANK' | 'PRIVATE_SECTOR_BANK';
  destinationInstitution: 'POST_OFFICE' | 'PUBLIC_SECTOR_BANK' | 'PRIVATE_SECTOR_BANK';
  isAuthorizedPpfAgencyBank: boolean; // Must be RBI-authorized bank
  hasPendingPpfLoanOutstanding: boolean;
}

export interface PpfTransferResult {
  isTransferPermitted: boolean;
  statutoryTransferFeeAmount: number; // Always ₹0 under Rule 12!
  preservesOriginalOpeningDate: boolean;
  effectiveMaturityYear: number; // 15 years from original opening
  isPartialWithdrawalEligibilityPreserved: boolean; // Eligible post 7 years
  isLoanFacilityPreserved: boolean;
  requiredDocumentationList: string[];
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

export function evaluatePpfTransferRules(input: PpfTransferInput): PpfTransferResult {
  const {
    standingBalanceAmount,
    originalAccountOpeningYear,
    currentYear,
    originInstitution,
    destinationInstitution,
    isAuthorizedPpfAgencyBank,
    hasPendingPpfLoanOutstanding,
  } = input;

  if (!isAuthorizedPpfAgencyBank && destinationInstitution !== 'POST_OFFICE') {
    return {
      isTransferPermitted: false,
      statutoryTransferFeeAmount: 0,
      preservesOriginalOpeningDate: false,
      effectiveMaturityYear: originalAccountOpeningYear + 15,
      isPartialWithdrawalEligibilityPreserved: false,
      isLoanFacilityPreserved: false,
      requiredDocumentationList: [],
      ineligibilityReason:
        'Destination bank branch is not authorized by Reserve Bank of India (RBI) to operate Public Provident Fund accounts.',
      complianceGuidance:
        'Select an authorized agency bank branch (SBI, PNB, Canara, Bank of Baroda, ICICI, HDFC, Axis, etc.) to process transfer.',
    };
  }

  const maturityYear = originalAccountOpeningYear + 15;
  const yearsActive = currentYear - originalAccountOpeningYear;
  const isPartialWithdrawalActive = yearsActive >= 6;

  const docs = [
    'Form SB-10(b) or Bank Transfer Application form duly signed.',
    'Original PPF Passbook of the originating office.',
    'Self-attested PAN and Aadhaar copies.',
    'Cheque/DD of principal balance + certified statement of account ledger from originating office.',
    'Fresh KYC and nomination form (Form 1) at destination branch.',
  ];

  let guidance = '';
  if (hasPendingPpfLoanOutstanding) {
    guidance = `Note on Active Loan: Transfer with outstanding loan requires originating office to send full loan repayment ledger. Destination office will continue deduction of concessional 1% interest. Balance of ₹${standingBalanceAmount.toLocaleString()} safely transferred with zero fee.`;
  } else {
    guidance = `Rule 12 Transfer Approved: 100% standing balance of ₹${standingBalanceAmount.toLocaleString()} transferred with ZERO statutory fee. Seniority preserved: Account retains ${originalAccountOpeningYear} inception and matures in ${maturityYear}.`;
  }

  return {
    isTransferPermitted: true,
    statutoryTransferFeeAmount: 0, // Rule 12 waives all fees
    preservesOriginalOpeningDate: true,
    effectiveMaturityYear: maturityYear,
    isPartialWithdrawalEligibilityPreserved: isPartialWithdrawalActive,
    isLoanFacilityPreserved: true,
    requiredDocumentationList: docs,
    ineligibilityReason: null,
    complianceGuidance: guidance,
  };
}

