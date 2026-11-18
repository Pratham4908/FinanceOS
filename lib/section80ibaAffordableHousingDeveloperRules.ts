/**
 * Feature 355: Section 80-IBA Affordable Housing Project Developer 100% Tax Holiday Engine
 *
 * Statutory References:
 * - Section 80-IBA of the Income-tax Act, 1961.
 * - Ministry of Housing and Urban Affairs (MoHUA) Affordable Housing Guidelines.
 *
 * Key Statutory Rules:
 * 1. Scope: 100% deduction of profits and gains derived from developing and building an approved housing project.
 * 2. Metro vs Non-Metro Statutory Matrix:
 *    - Metro Cities (Delhi NCR, Mumbai MMR, Kolkata, Chennai, Bengaluru, Hyderabad):
 *      (a) Plot of land >= 1,000 square metres.
 *      (b) Carpet area of residential units <= 60 square metres (645 sq.ft).
 *    - Non-Metro Cities (All other locations):
 *      (a) Plot of land >= 2,000 square metres.
 *      (b) Carpet area of residential units <= 90 square metres (968 sq.ft).
 * 3. Commercial Area Cap:
 *    - Built-up area of commercial establishments (shops, offices) cannot exceed 3% of aggregate built-up area.
 * 4. 5-Year Completion Mandate:
 *    - Project must be completed and certificate of completion obtained within 5 YEARS from date of approval.
 *    - If not completed within 5 years, the total deduction claimed in earlier years is deemed to be
 *      taxable income of the developer in the year in which the 5-year limit expires!
 */

export type CityCategory = 'METRO_CITIES' | 'NON_METRO_CITIES';

export interface Section80ibaInput {
  cityCategory: CityCategory;
  plotSizeSquareMetres: number;
  maxCarpetAreaOfAnyUnitSquareMetres: number;
  totalBuiltUpAreaSquareMetres: number;
  commercialBuiltUpAreaSquareMetres: number;
  isCompletedWithin5Years: boolean;
  projectProfits: number;
  developerCorporateTaxRatePercent: number; // e.g. 25%
}

export interface Section80ibaResult {
  isEligible: boolean;
  disqualificationReason?: string;
  isPlotSizeCompliant: boolean;
  isCarpetAreaCompliant: boolean;
  isCommercialAreaCompliant: boolean;
  commercialAreaPercentage: number;
  deduction100PercentAllowed: number;
  taxableDeveloperProfits: number;
  taxSaved: number;
  isDeemedTaxClawbackTriggered: boolean;
  notes: string[];
}

export function calculateSection80ibaDeveloperHoliday(
  input: Section80ibaInput,
): Section80ibaResult {
  const notes: string[] = [];
  const profits = Math.max(0, input.projectProfits);
  const taxRate = (input.developerCorporateTaxRatePercent || 25) / 100;

  const isMetro = input.cityCategory === 'METRO_CITIES';
  const minPlotSize = isMetro ? 1000 : 2000;
  const maxCarpetArea = isMetro ? 60 : 90;

  // Criteria 1: Plot size
  const isPlotSizeOk = input.plotSizeSquareMetres >= minPlotSize;

  // Criteria 2: Carpet area
  const isCarpetAreaOk = input.maxCarpetAreaOfAnyUnitSquareMetres <= maxCarpetArea;

  // Criteria 3: Commercial cap <= 3%
  const commercialPct =
    input.totalBuiltUpAreaSquareMetres > 0
      ? (input.commercialBuiltUpAreaSquareMetres / input.totalBuiltUpAreaSquareMetres) * 100
      : 0;
  const isCommercialOk = commercialPct <= 3.0;

  // Check 5-Year Completion Clawback
  if (!input.isCompletedWithin5Years) {
    return {
      isEligible: false,
      disqualificationReason:
        'Project failed to obtain completion certificate within 5 years from approval date. Section 80-IBA(2) clawback triggered: past deductions are deemed taxable income.',
      isPlotSizeCompliant: isPlotSizeOk,
      isCarpetAreaCompliant: isCarpetAreaOk,
      isCommercialAreaCompliant: isCommercialOk,
      commercialAreaPercentage: parseFloat(commercialPct.toFixed(2)),
      deduction100PercentAllowed: 0,
      taxableDeveloperProfits: profits,
      taxSaved: 0,
      isDeemedTaxClawbackTriggered: true,
      notes: ['5-year completion failure: Clawback deemed income triggered.'],
    };
  }

  if (!isPlotSizeOk) {
    return {
      isEligible: false,
      disqualificationReason: `Plot size of ${input.plotSizeSquareMetres} sq.m is less than statutory minimum ${minPlotSize} sq.m for ${isMetro ? 'Metro' : 'Non-Metro'} category.`,
      isPlotSizeCompliant: false,
      isCarpetAreaCompliant: isCarpetAreaOk,
      isCommercialAreaCompliant: isCommercialOk,
      commercialAreaPercentage: parseFloat(commercialPct.toFixed(2)),
      deduction100PercentAllowed: 0,
      taxableDeveloperProfits: profits,
      taxSaved: 0,
      isDeemedTaxClawbackTriggered: false,
      notes: ['Plot size below statutory benchmark.'],
    };
  }

  if (!isCarpetAreaOk) {
    return {
      isEligible: false,
      disqualificationReason: `Unit carpet area of ${input.maxCarpetAreaOfAnyUnitSquareMetres} sq.m exceeds statutory affordable cap of ${maxCarpetArea} sq.m for ${isMetro ? 'Metro' : 'Non-Metro'}.`,
      isPlotSizeCompliant: true,
      isCarpetAreaCompliant: false,
      isCommercialAreaCompliant: isCommercialOk,
      commercialAreaPercentage: parseFloat(commercialPct.toFixed(2)),
      deduction100PercentAllowed: 0,
      taxableDeveloperProfits: profits,
      taxSaved: 0,
      isDeemedTaxClawbackTriggered: false,
      notes: ['Carpet area exceeds affordable housing ceiling.'],
    };
  }

  if (!isCommercialOk) {
    return {
      isEligible: false,
      disqualificationReason: `Commercial built-up area (${commercialPct.toFixed(2)}%) exceeds the strict 3.0% statutory ceiling.`,
      isPlotSizeCompliant: true,
      isCarpetAreaCompliant: true,
      isCommercialAreaCompliant: false,
      commercialAreaPercentage: parseFloat(commercialPct.toFixed(2)),
      deduction100PercentAllowed: 0,
      taxableDeveloperProfits: profits,
      taxSaved: 0,
      isDeemedTaxClawbackTriggered: false,
      notes: ['Commercial area exceeds 3% ceiling.'],
    };
  }

  const taxSaved = profits * taxRate;

  notes.push(
    `100% Tax Holiday Approved: ₹${profits.toLocaleString('en-IN')} developer profits 100% exempt under Section 80-IBA.`,
  );
  notes.push(
    `Statutory Specs Verified: ${isMetro ? 'Metro' : 'Non-Metro'} plot >= ${minPlotSize} sq.m, carpet <= ${maxCarpetArea} sq.m, commercial <= 3.0%.`,
  );

  return {
    isEligible: true,
    isPlotSizeCompliant: true,
    isCarpetAreaCompliant: true,
    isCommercialAreaCompliant: true,
    commercialAreaPercentage: parseFloat(commercialPct.toFixed(2)),
    deduction100PercentAllowed: profits,
    taxableDeveloperProfits: 0,
    taxSaved: Math.round(taxSaved),
    isDeemedTaxClawbackTriggered: false,
    notes,
  };
}
