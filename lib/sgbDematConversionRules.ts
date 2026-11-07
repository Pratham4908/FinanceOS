/**
 * Feature 260: Sovereign Gold Bond (SGB) Demat vs Physical Certificate Conversion & Liquidity Gateway
 * Reference: RBI Master Direction - Sovereign Gold Bond Scheme, Depositories Act 1996, SEBI Guidelines.
 */

export interface SgbDematConversionInput {
  numberOfUnitsGrams: number; // e.g. 50 grams
  currentSecondaryMarketPricePerGram: number; // e.g. ₹7,600
  holdingMode: 'PHYSICAL_CERTIFICATE_OF_HOLDING' | 'DEMAT_NSDL_CDSL';
  dematAccountActiveWithMatchingPan: boolean;
  yearsElapsedSinceIssue: number; // e.g. 3 years
}

export interface SgbDematConversionResult {
  holdingMode: 'PHYSICAL_CERTIFICATE_OF_HOLDING' | 'DEMAT_NSDL_CDSL';
  isEligibleForImmediateExchangeTrading: boolean;
  isEligibleForRbiPrematureRedemption: boolean; // Only in 5th, 6th, 7th years
  canPledgeForLoanOrTradingMargin: boolean; // Demat allows instant pledge (LAS / broker margin)
  canDematerialize: boolean;
  estimatedPortfolioValue: number;
  dematConversionSteps: string[];
  liquidityWarning: string | null;
  complianceGuidance: string;
}

export function evaluateSgbDematConversion(
  input: SgbDematConversionInput
): SgbDematConversionResult {
  const {
    numberOfUnitsGrams,
    currentSecondaryMarketPricePerGram,
    holdingMode,
    dematAccountActiveWithMatchingPan,
    yearsElapsedSinceIssue,
  } = input;

  const portfolioValue = numberOfUnitsGrams * currentSecondaryMarketPricePerGram;
  const isDemat = holdingMode === 'DEMAT_NSDL_CDSL';
  const isRbiWindowOpen = yearsElapsedSinceIssue >= 5 && yearsElapsedSinceIssue <= 7;

  let canDematerialize = false;
  let steps: string[] = [];
  let liquidityWarning: string | null = null;

  if (isDemat) {
    steps = [
      'Bonds are credited in Demat (NSDL/CDSL).',
      'Tradable on NSE/BSE capital market segment under ticker (e.g. SGBMAY29).',
      'Instant pledging eligible for broker trading margin or bank collateral.',
    ];
  } else {
    canDematerialize = dematAccountActiveWithMatchingPan;
    if (!dematAccountActiveWithMatchingPan) {
      steps = [
        'Open or verify active Demat account with NSDL/CDSL depository participant.',
        'Ensure PAN and Investor ID match RBI E-Kuber records exactly.',
      ];
      liquidityWarning =
        'Physical Certificate of Holding has ZERO secondary market liquidity. You cannot sell on NSE/BSE until dematerialized or wait until RBI redemption window.';
    } else {
      steps = [
        'Submit Demat Request Form (DRF) to your Depository Participant (DP).',
        'Attach original RBI Certificate of Holding and self-attested PAN.',
        'DP lodges request via E-Kuber; RBI validates PAN and extinguishes physical certificate.',
        'Electronic credit arrives in Demat account within 10-15 business days with zero stamp duty.',
      ];
      if (!isRbiWindowOpen) {
        liquidityWarning =
          'RBI premature redemption is locked (years 1-4). Dematerializing into Demat is your ONLY way to liquidate prior to Year 5.';
      }
    }
  }

  return {
    holdingMode,
    isEligibleForImmediateExchangeTrading: isDemat,
    isEligibleForRbiPrematureRedemption: isRbiWindowOpen,
    canPledgeForLoanOrTradingMargin: isDemat,
    canDematerialize,
    estimatedPortfolioValue: portfolioValue,
    dematConversionSteps: steps,
    liquidityWarning,
    complianceGuidance: isDemat
      ? `Full Demat Liquidity: ${numberOfUnitsGrams}g valued at ₹${portfolioValue.toLocaleString()} is live on exchange order books. Transferable, pledgeable, and sellable anytime.`
      : `Physical Certificate Mode: Demat conversion unlocks instant stock exchange exits without waiting for RBI semi-annual redemption tranches.`,
  };
}

