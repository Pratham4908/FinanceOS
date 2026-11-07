/**
 * Feature 246: Section 80C Sukanya Samriddhi Yojana (SSY) ₹1.5 Lakhs Stacking & Multi-Girl Child Exemption Matrix
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 3(2) Proviso, Section 80C(2)(xvii).
 */

export interface GirlChildSsyAccount {
  girlChildName: string;
  depositAmountInFy: number;
  isMultipleBirthSecondOrFirstOrder: boolean; // Twins/triplets born
  hasDoctorMedicalCertificate: boolean;
}

export interface SsyMultiChildInput {
  girlChildrenAccounts: GirlChildSsyAccount[];
  otherSection80cInvestments: number; // EPF, PPF, ELSS, Insurance
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
}

export interface SsyMultiChildResult {
  isAllAccountsLegallyPermitted: boolean;
  totalGirlChildrenCount: number;
  permissibleAccountsCount: number;
  disallowedAccountsCount: number;
  totalSsyDepositedInFy: number;
  eligibleSsyDepositsFor80c: number;
  approvedSection80cDeduction: number;
  unutilizedExcessSavings: number;
  statutoryMax80cCap: number; // ₹1,50,000
  annualSovereignYieldEarnedAt8_2Pct: number;
  statutoryComplianceReport: string;
}

const SECTION_80C_CEILING = 150000;
const SSY_ANNUAL_MAX_PER_ACCOUNT = 150000;

export function evaluateSsyMultiGirlChildRules(input: SsyMultiChildInput): SsyMultiChildResult {
  const { girlChildrenAccounts, otherSection80cInvestments, taxRegime } = input;

  const count = girlChildrenAccounts.length;
  let permissibleCount = 0;
  let disallowedCount = 0;
  let eligibleSsyTotal = 0;
  let totalDeposited = 0;

  for (let i = 0; i < count; i++) {
    const acc = girlChildrenAccounts[i];
    const cappedDeposit = Math.min(acc.depositAmountInFy, SSY_ANNUAL_MAX_PER_ACCOUNT);
    totalDeposited += acc.depositAmountInFy;

    if (i < 2) {
      // First two accounts are always legally valid
      permissibleCount++;
      eligibleSsyTotal += cappedDeposit;
    } else {
      // 3rd or subsequent account requires twins/triplets multiple birth documentation
      if (acc.isMultipleBirthSecondOrFirstOrder && acc.hasDoctorMedicalCertificate) {
        permissibleCount++;
        eligibleSsyTotal += cappedDeposit;
      } else {
        disallowedCount++;
      }
    }
  }

  const isAllValid = disallowedCount === 0;

  // Section 80C calculation (Old Regime only)
  let approved80c = 0;
  let unutilized = 0;

  if (taxRegime === "OLD_TAX_REGIME") {
    const total80cCandidate = otherSection80cInvestments + eligibleSsyTotal;
    approved80c = Math.min(total80cCandidate, SECTION_80C_CEILING);
    unutilized = Math.max(0, total80cCandidate - SECTION_80C_CEILING);
  } else {
    unutilized = otherSection80cInvestments + totalDeposited;
  }

  const annualYield = Math.round(eligibleSsyTotal * 0.082); // 8.2% sovereign tax-free interest

  let reportMsg = "";
  if (count > 2 && isAllValid) {
    reportMsg = `Multiple Birth Statutory Exemption Confirmed: All ${count} girl child SSY accounts are legally valid under Rule 3(2) Proviso (twins/triplets medical documentation certified). Total ₹${eligibleSsyTotal.toLocaleString()} earns 8.2% sovereign EEE tax-free interest.`;
  } else if (disallowedCount > 0) {
    reportMsg = `ILLEGAL ACCOUNT DETECTED: Family has ${count} SSY accounts without twins/triplets medical certification. Rule 3(2) restricts SSY to maximum 2 girl children. ${disallowedCount} account(s) will be closed by Post Office/Bank with deposits refunded at POSA interest.`;
  } else {
    reportMsg = `Standard SSY compliance verified for ${count} girl child account(s). Stacked under Section 80C(2)(xvii).`;
  }

  return {
    isAllAccountsLegallyPermitted: isAllValid,
    totalGirlChildrenCount: count,
    permissibleAccountsCount: permissibleCount,
    disallowedAccountsCount: disallowedCount,
    totalSsyDepositedInFy: totalDeposited,
    eligibleSsyDepositsFor80c: eligibleSsyTotal,
    approvedSection80cDeduction: approved80c,
    unutilizedExcessSavings: unutilized,
    statutoryMax80cCap: SECTION_80C_CEILING,
    annualSovereignYieldEarnedAt8_2Pct: annualYield,
    statutoryComplianceReport: reportMsg,
  };
}

