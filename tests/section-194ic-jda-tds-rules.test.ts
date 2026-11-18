import { calculateSection194icJdaTds } from '../lib/section194icJdaTdsRules';

describe('Feature 333: Section 194-IC Joint Development Agreement (JDA) TDS Engine', () => {
  it('deducts 10% TDS on monetary consideration paid to Individual landowner under registered JDA', () => {
    const res = calculateSection194icJdaTds({
      isRegisteredSpecifiedAgreementUnder45_5A: true,
      isLandownerIndividualOrHuf: true,
      monetaryConsiderationPaid: 2500000, // ₹25 Lakhs advance
      inKindFlatsEstimatedValue: 30000000, // ₹3 Crores flats
      hasLandownerValidPan: true,
      hasCompletionCertificateBeenIssued: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(250000); // 10% of 25L
    expect(res.netMonetaryPayoutToLandowner).toBe(2250000);
    expect(res.inKindConsiderationExemptFromTds).toBe(30000000);
    expect(res.capitalGainTaxabilityYear).toContain('Deferred under Section 45(5A)');
  });

  it('deducts 20% penal TDS when landowner lacks valid PAN', () => {
    const res = calculateSection194icJdaTds({
      isRegisteredSpecifiedAgreementUnder45_5A: true,
      isLandownerIndividualOrHuf: true,
      monetaryConsiderationPaid: 1000000,
      inKindFlatsEstimatedValue: 15000000,
      hasLandownerValidPan: false,
      hasCompletionCertificateBeenIssued: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(200000);
  });

  it('exempts pure in-kind development agreements where zero monetary consideration is paid', () => {
    const res = calculateSection194icJdaTds({
      isRegisteredSpecifiedAgreementUnder45_5A: true,
      isLandownerIndividualOrHuf: true,
      monetaryConsiderationPaid: 0,
      inKindFlatsEstimatedValue: 20000000,
      hasLandownerValidPan: true,
      hasCompletionCertificateBeenIssued: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.exemptionGround).toContain('Purely in-kind development agreement');
    expect(res.capitalGainTaxabilityYear).toContain('Completion Certificate issued');
  });

  it('disqualifies corporate landowners from Section 194-IC (restricted to Individual/HUF)', () => {
    const res = calculateSection194icJdaTds({
      isRegisteredSpecifiedAgreementUnder45_5A: true,
      isLandownerIndividualOrHuf: false, // Corporate landowner
      monetaryConsiderationPaid: 5000000,
      inKindFlatsEstimatedValue: 40000000,
      hasLandownerValidPan: true,
      hasCompletionCertificateBeenIssued: false,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.exemptionGround).toContain('Landowner is not an Individual or HUF');
  });
});
