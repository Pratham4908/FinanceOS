export interface WeddingBudgetConfig {
  totalTargetBudgetInr: number; // e.g. ₹25,00,000
  expectedGuestCount: number; // e.g. 400 guests
  eventsCount?: number; // e.g. 3 (Sangeet/Mehendi, Wedding, Reception)
  includeGoldJewelryAllocation?: boolean;
}

export interface BudgetItemAllocation {
  category: string;
  percentage: number;
  allocatedAmountInr: number;
  recommendedPerGuestCostInr: number;
  guidelines: string;
}

export interface WeddingBudgetReport {
  totalBudgetInr: number;
  guestCount: number;
  eventsCount: number;
  costPerGuestInr: number;
  emergencyContingencyBufferInr: number; // 7% reserved
  spendableBudgetInr: number;
  allocations: BudgetItemAllocation[];
  budgetTierClassification: "Budget-Conscious" | "Premium-Grand" | "Luxury-Destination";
}

export function calculateWeddingBudget(config: WeddingBudgetConfig): WeddingBudgetReport {
  const budget = Math.max(200000, config.totalTargetBudgetInr);
  const guests = Math.max(20, config.expectedGuestCount);
  const events = Math.max(1, config.eventsCount || 3);
  const costPerGuest = Math.round(budget / guests);

  // 7% Mandatory Emergency Buffer
  const contingencyBuffer = Math.round(budget * 0.07);
  const spendableBudget = budget - contingencyBuffer;

  const allocations: BudgetItemAllocation[] = [
    {
      category: "Venue, Catering & Banquets",
      percentage: 38,
      allocatedAmountInr: Math.round(spendableBudget * 0.38),
      recommendedPerGuestCostInr: Math.round((spendableBudget * 0.38) / guests),
      guidelines: "Food plate rates across all events + Hall rent + Welcome drinks",
    },
    {
      category: "Jewelry & Gold Assets",
      percentage: config.includeGoldJewelryAllocation !== false ? 22 : 5,
      allocatedAmountInr: Math.round(spendableBudget * (config.includeGoldJewelryAllocation !== false ? 0.22 : 0.05)),
      recommendedPerGuestCostInr: 0,
      guidelines: "Hallmarked 22K/24K gold investment retaining lifelong wealth value",
    },
    {
      category: "Decor, Floral & Theme Staging",
      percentage: 12,
      allocatedAmountInr: Math.round(spendableBudget * 0.12),
      recommendedPerGuestCostInr: Math.round((spendableBudget * 0.12) / guests),
      guidelines: "Mandap, floral entry, lighting, stage backdrop",
    },
    {
      category: "Bridal & Groom Couture",
      percentage: 10,
      allocatedAmountInr: Math.round(spendableBudget * 0.10),
      recommendedPerGuestCostInr: 0,
      guidelines: "Outfits for all main functions + alterations & styling",
    },
    {
      category: "Photography, Cinema & Drones",
      percentage: 8,
      allocatedAmountInr: Math.round(spendableBudget * 0.08),
      recommendedPerGuestCostInr: 0,
      guidelines: "Candid photography, traditional video, teaser reels & drone coverage",
    },
    {
      category: "Guest Logistics & Hotel Rooms",
      percentage: 6,
      allocatedAmountInr: Math.round(spendableBudget * 0.06),
      recommendedPerGuestCostInr: Math.round((spendableBudget * 0.06) / guests),
      guidelines: "Out-of-town relative stay, airport pickups, transport",
    },
    {
      category: "Music, DJ, Sound & Panditji",
      percentage: 4,
      allocatedAmountInr: Math.round(spendableBudget * 0.04),
      recommendedPerGuestCostInr: 0,
      guidelines: "Dhol, DJ setup, ceremonial pandit dakshina, pooja samagri",
    },
  ];

  let tier: WeddingBudgetReport["budgetTierClassification"] = "Budget-Conscious";
  if (budget >= 5000000 || costPerGuest >= 10000) {
    tier = "Luxury-Destination";
  } else if (budget >= 2000000 || costPerGuest >= 4000) {
    tier = "Premium-Grand";
  }

  return {
    totalBudgetInr: budget,
    guestCount: guests,
    eventsCount: events,
    costPerGuestInr: costPerGuest,
    emergencyContingencyBufferInr: contingencyBuffer,
    spendableBudgetInr: spendableBudget,
    allocations,
    budgetTierClassification: tier,
  };
}

