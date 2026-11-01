export interface CreditCardProfile {
  id: string;
  name: string;
  bank: string;
  defaultPointName: string;
  cashbackValuePerPointInr: number; // e.g. 0.25
  catalogValuePerPointInr: number; // e.g. 0.35
  airMilesValuePerPointInr: number; // e.g. 1.00 - 1.50
  luxuryHotelValuePerPointInr: number; // e.g. 1.80 - 3.60
  topPartners: string[];
}

export const SUPPORTED_CARDS: CreditCardProfile[] = [
  {
    id: "hdfc_infinia",
    name: "HDFC Infinia Metal",
    bank: "HDFC Bank",
    defaultPointName: "Reward Points",
    cashbackValuePerPointInr: 0.30,
    catalogValuePerPointInr: 0.50,
    airMilesValuePerPointInr: 1.00,
    luxuryHotelValuePerPointInr: 1.00, // SmartBuy 1:1 on Flights/Hotels
    topPartners: ["SmartBuy Hotels (₹1)", "SmartBuy Flights (₹1)", "KrisFlyer 1:1", "Apple Products (₹1)"],
  },
  {
    id: "axis_atlas",
    name: "Axis Atlas Card",
    bank: "Axis Bank",
    defaultPointName: "EDGE Miles",
    cashbackValuePerPointInr: 0.50,
    catalogValuePerPointInr: 0.70,
    airMilesValuePerPointInr: 2.00, // 1 EM = 2 Partner Points
    luxuryHotelValuePerPointInr: 3.60, // Accor ALL 1:2 (1 Accor pt = ~₹1.80 => ₹3.60/EM)
    topPartners: ["Accor ALL (₹3.60)", "Singapore KrisFlyer (₹2.00)", "Qatar Privilege (₹2.00)", "Marriott Bonvoy (₹1.50)"],
  },
  {
    id: "amex_platinum",
    name: "Amex Platinum / MRCC",
    bank: "American Express",
    defaultPointName: "Membership Rewards",
    cashbackValuePerPointInr: 0.25,
    catalogValuePerPointInr: 0.35,
    airMilesValuePerPointInr: 0.60,
    luxuryHotelValuePerPointInr: 0.85, // Marriott Bonvoy 1:1 transfer or Taj vouchers
    topPartners: ["Marriott Bonvoy (₹0.85)", "Taj Experiences (₹0.60)", "Virgin Atlantic (₹0.70)"],
  },
  {
    id: "sbi_cashback",
    name: "SBI Cashback / Tata Neu",
    bank: "SBI / Tata Neu",
    defaultPointName: "Cashback / NeuCoins",
    cashbackValuePerPointInr: 1.00,
    catalogValuePerPointInr: 1.00,
    airMilesValuePerPointInr: 1.00,
    luxuryHotelValuePerPointInr: 1.00, // 1 NeuCoin = ₹1 across Tata Brands
    topPartners: ["Direct Statement Credit (₹1.00)", "Air India Express (₹1.00)", "Taj Hotels (₹1.00)"],
  },
];

export interface RewardValuationReport {
  card: CreditCardProfile;
  pointsCount: number;
  cashbackValue: number;
  catalogValue: number;
  airMilesValue: number;
  luxuryHotelValue: number;
  optimalRedemptionValue: number;
  arbitrageGainVsCashback: number; // optimal - cashback
  arbitrageMultiplier: number; // optimal / cashback
  recommendation: string;
}

export function calculateRewardValuation(cardId: string, points: number): RewardValuationReport {
  const card = SUPPORTED_CARDS.find((c) => c.id === cardId) || SUPPORTED_CARDS[0];
  const count = Math.max(0, points);

  const cashbackValue = Math.round(count * card.cashbackValuePerPointInr);
  const catalogValue = Math.round(count * card.catalogValuePerPointInr);
  const airMilesValue = Math.round(count * card.airMilesValuePerPointInr);
  const luxuryHotelValue = Math.round(count * card.luxuryHotelValuePerPointInr);

  const optimalRedemptionValue = Math.max(cashbackValue, catalogValue, airMilesValue, luxuryHotelValue);
  const arbitrageGainVsCashback = Math.max(0, optimalRedemptionValue - cashbackValue);
  const arbitrageMultiplier = cashbackValue > 0 ? Number((optimalRedemptionValue / cashbackValue).toFixed(1)) : 1.0;

  let recommendation = `Redeem via ${card.topPartners[0]} for peak value.`;
  if (luxuryHotelValue >= airMilesValue && luxuryHotelValue > cashbackValue) {
    recommendation = `🔥 Peak Arbitrage: Transfer to ${card.topPartners[0]} for ₹${luxuryHotelValue.toLocaleString("en-IN")} worth of luxury stays! Avoid cashback redemption (which loses ₹${arbitrageGainVsCashback.toLocaleString("en-IN")}).`;
  } else if (airMilesValue > cashbackValue) {
    recommendation = `✈️ Flight Upgrade: Transfer to Airline Miles to unlock ₹${airMilesValue.toLocaleString("en-IN")} in flight tickets.`;
  } else {
    recommendation = `Direct statement credit provides 1:1 guaranteed ₹${cashbackValue.toLocaleString("en-IN")} value.`;
  }

  return {
    card,
    pointsCount: count,
    cashbackValue,
    catalogValue,
    airMilesValue,
    luxuryHotelValue,
    optimalRedemptionValue,
    arbitrageGainVsCashback,
    arbitrageMultiplier,
    recommendation,
  };
}

