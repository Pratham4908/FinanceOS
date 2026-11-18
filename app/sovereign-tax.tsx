import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";

// Features 356 to 365
import { StampDutyAcquisition80cCard } from "@/components/StampDutyAcquisition80cCard";
import { Section194lbcSecuritisationTrustCard } from "@/components/Section194lbcSecuritisationTrustCard";
import { Section80mInterCorporateDividendCard } from "@/components/Section80mInterCorporateDividendCard";
import { Section54hCompulsoryAcquisitionCard } from "@/components/Section54hCompulsoryAcquisitionCard";
import { PotdVsTaxSaverBankFdCard } from "@/components/PotdVsTaxSaverBankFdCard";
import { Section194ldFiiBondCard } from "@/components/Section194ldFiiBondCard";
import { Section80pCooperativeTaxReliefCard } from "@/components/Section80pCooperativeTaxReliefCard";
import { Section80ggHraExemptionCard } from "@/components/Section80ggHraExemptionCard";
import { SgbBudget2024HarmonizedTaxCard } from "@/components/SgbBudget2024HarmonizedTaxCard";
import { Section194eeNssTdsCard } from "@/components/Section194eeNssTdsCard";

// Features 346 to 355
import { ScssDemiseContinuationCard } from "@/components/ScssDemiseContinuationCard";
import { NpsSection80ccdOptimizerCard } from "@/components/NpsSection80ccdOptimizerCard";
import { Section54eeStartupUnitsCard } from "@/components/Section54eeStartupUnitsCard";
import { Section194hBrokerageCard } from "@/components/Section194hBrokerageCard";
import { MsscPartialWithdrawalCard } from "@/components/MsscPartialWithdrawalCard";
import { Section10_10dLipCapCard } from "@/components/Section10_10dLipCapCard";
import { Section80uDisabilityCard } from "@/components/Section80uDisabilityCard";
import { Section80paProducerCompanyCard } from "@/components/Section80paProducerCompanyCard";
import { Section194lcForeignBorrowingCard } from "@/components/Section194lcForeignBorrowingCard";
import { Section80ibaAffordableHousingCard } from "@/components/Section80ibaAffordableHousingCard";

// Features 336 to 345
import { Section80iacStartupCard } from "@/components/Section80iacStartupCard";
import { MultiTierWithholdingResolutionCard } from "@/components/MultiTierWithholdingResolutionCard";
import { Section54gbStartupEquityCard } from "@/components/Section54gbStartupEquityCard";
import { ReverseMortgageSection10_43Card } from "@/components/ReverseMortgageSection10_43Card";
import { Section194pSuperSeniorCard } from "@/components/Section194pSuperSeniorCard";
import { Section80jjaaEmploymentCard } from "@/components/Section80jjaaEmploymentCard";
import { Rule11uaUnquotedSharesCard } from "@/components/Rule11uaUnquotedSharesCard";
import { Section194iaMultiPartySplitCard } from "@/components/Section194iaMultiPartySplitCard";
import { SgbInheritanceTransmissionCard } from "@/components/SgbInheritanceTransmissionCard";
import { PomisToRdAutoSipCard } from "@/components/PomisToRdAutoSipCard";

// Features 326 to 335
import { Section80qqb80rrbRoyaltyCard } from "@/components/Section80qqb80rrbRoyaltyCard";
import { Section194oEcommerceCard } from "@/components/Section194oEcommerceCard";
import { Section54dIndustrialAcquisitionCard } from "@/components/Section54dIndustrialAcquisitionCard";
import { Nss87Section80ccaCard } from "@/components/Nss87Section80ccaCard";
import { Section194sCryptoTdsCard } from "@/components/Section194sCryptoTdsCard";
import { Section80jjaWasteManagementCard } from "@/components/Section80jjaWasteManagementCard";
import { Section54gSezShiftingCard } from "@/components/Section54gSezShiftingCard";
import { Section194icJdaTdsCard } from "@/components/Section194icJdaTdsCard";
import { Section80laGiftCityCard } from "@/components/Section80laGiftCityCard";
import { PomisJointSplitCard } from "@/components/PomisJointSplitCard";

// Features 316 to 325
import { Section80ggaScientificDonationCard } from "@/components/Section80ggaScientificDonationCard";
import { Section194laCompulsoryAcquisitionCard } from "@/components/Section194laCompulsoryAcquisitionCard";
import { Section80ttbSeniorInterestCard } from "@/components/Section80ttbSeniorInterestCard";
import { Section54fProportionalCapitalGainsCard } from "@/components/Section54fProportionalCapitalGainsCard";
import { MsscMahilaSammanCard } from "@/components/MsscMahilaSammanCard";
import { Section194rPerksTdsCard } from "@/components/Section194rPerksTdsCard";
import { Section80ggb80ggcPoliticalDonationCard } from "@/components/Section80ggb80ggcPoliticalDonationCard";
import { Section194nCashWithdrawalCard } from "@/components/Section194nCashWithdrawalCard";
import { PosaSection10_15ExemptionCard } from "@/components/PosaSection10_15ExemptionCard";
import { Section194baOnlineGamingCard } from "@/components/Section194baOnlineGamingCard";

// Features 306 to 315
import { Section80ddbCriticalIllnessCard } from "@/components/Section80ddbCriticalIllnessCard";
import { Section194ibMonthlyRentTdsCard } from "@/components/Section194ibMonthlyRentTdsCard";
import { SsyMarriageClosureCard } from "@/components/SsyMarriageClosureCard";
import { Section54ecIssuerMatrixCard } from "@/components/Section54ecIssuerMatrixCard";
import { Section194kMfDividendTdsCard } from "@/components/Section194kMfDividendTdsCard";
import { PotdTenureComparisonCard } from "@/components/PotdTenureComparisonCard";
import { Section80eEducationLoanCard } from "@/components/Section80eEducationLoanCard";
import { SgbGiftTaxationMatrixCard } from "@/components/SgbGiftTaxationMatrixCard";
import { Section194gLotteryCommissionCard } from "@/components/Section194gLotteryCommissionCard";
import { PpfRule10PrematureClosureCard } from "@/components/PpfRule10PrematureClosureCard";

// Features 296 to 305
import { Section80eeaAffordableHousingCard } from "@/components/Section80eeaAffordableHousingCard";
import { Section194mIndividualTdsCard } from "@/components/Section194mIndividualTdsCard";
import { NscAccruedInterest80cCard } from "@/components/NscAccruedInterest80cCard";
import { Section54vs54ecComparisonCard } from "@/components/Section54vs54ecComparisonCard";
import { Section194iaSdvComparisonCard } from "@/components/Section194iaSdvComparisonCard";
import { ScssForm15hEligibilityCard } from "@/components/ScssForm15hEligibilityCard";
import { SgbRbiPrematureRedemptionCard } from "@/components/SgbRbiPrematureRedemptionCard";
import { Section80eebEvLoanInterestCard } from "@/components/Section80eebEvLoanInterestCard";
import { PordDefaultFeeCard } from "@/components/PordDefaultFeeCard";
import { Section194qVs206c1hCard } from "@/components/Section194qVs206c1hCard";

type CategoryFilter = "ALL" | "TAX_TDS" | "POST_OFFICE" | "SGB_BONDS" | "DEDUCTIONS";

export default function SovereignTaxScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("ALL");

  const categories: { label: string; key: CategoryFilter }[] = [
    { label: "All Modules (365)", key: "ALL" },
    { label: "TDS & Capital Gains", key: "TAX_TDS" },
    { label: "Post Office & PPF", key: "POST_OFFICE" },
    { label: "Sovereign Gold (SGB)", key: "SGB_BONDS" },
    { label: "Chapter VI-A Deductions", key: "DEDUCTIONS" },
  ];

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 60,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={s.topNav}>
          <Pressable
            style={s.backBtn}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={s.headerBadge}>
            <Text style={s.headerBadgeText}>365 STATUTORY MODULES</Text>
          </View>
        </View>

        <Text style={s.title}>Sovereign Tax &amp; Wealth Vault</Text>
        <Text style={s.subtitle}>
          Exhaustive suite of Indian sovereign wealth rules, Income Tax Act provisions (Budget 2024),
          RBI bond guidelines, Post Office schemes, and statutory deduction sentinels.
        </Text>

        {/* Search Input */}
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.secondary} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search section, scheme, or rule (e.g. 194, SGB, PPF, 80D)..."
            placeholderTextColor={colors.muted}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color={colors.secondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Category Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow}>
          {categories.map((c) => (
            <Pressable
              key={c.key}
              style={[s.filterChip, category === c.key && s.filterChipActive]}
              onPress={() => setCategory(c.key)}
              accessibilityRole="button"
              accessibilityLabel={c.label}
            >
              <Text style={[s.filterChipText, category === c.key && s.filterChipTextActive]}>
                {c.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Active Batch Cards */}
        <View style={s.cardsSection}>
          <Text style={s.batchHeader}>Features 356 - 365 (Stamp Duty 80C, 194-LBC Trust, 80-M Dividend, 54H Acquisition, POTD vs Bank FD, 194-LD FPI Bonds, 80P Co-op, 80GG Rent, SGB Budget 2024, 194-EE NSS)</Text>

          {/* Feature 356 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <StampDutyAcquisition80cCard />
          )}

          {/* Feature 357 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194lbcSecuritisationTrustCard />
          )}

          {/* Feature 358 */}
          {(category === "ALL" || category === "DEDUCTIONS" || category === "TAX_TDS") && (
            <Section80mInterCorporateDividendCard />
          )}

          {/* Feature 359 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54hCompulsoryAcquisitionCard />
          )}

          {/* Feature 360 */}
          {(category === "ALL" || category === "POST_OFFICE" || category === "DEDUCTIONS") && (
            <PotdVsTaxSaverBankFdCard />
          )}

          {/* Feature 361 */}
          {(category === "ALL" || category === "TAX_TDS" || category === "SGB_BONDS") && (
            <Section194ldFiiBondCard />
          )}

          {/* Feature 362 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80pCooperativeTaxReliefCard />
          )}

          {/* Feature 363 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80ggHraExemptionCard />
          )}

          {/* Feature 364 */}
          {(category === "ALL" || category === "SGB_BONDS" || category === "TAX_TDS") && (
            <SgbBudget2024HarmonizedTaxCard />
          )}

          {/* Feature 365 */}
          {(category === "ALL" || category === "POST_OFFICE" || category === "TAX_TDS") && (
            <Section194eeNssTdsCard />
          )}

          <Text style={s.batchHeader}>Features 346 - 355 (SCSS Demise, NPS Tiered Optimizer, 54EE AIF, 194-H Brokerage, MSSC Liquidity, 10(10D) LIP Cap, 80U Disability, 80PA Producer Co, 194-LC Foreign Debt, 80-IBA Housing)</Text>

          {/* Feature 346 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <ScssDemiseContinuationCard />
          )}

          {/* Feature 347 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <NpsSection80ccdOptimizerCard />
          )}

          {/* Feature 348 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54eeStartupUnitsCard />
          )}

          {/* Feature 349 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194hBrokerageCard />
          )}

          {/* Feature 350 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <MsscPartialWithdrawalCard />
          )}

          {/* Feature 351 */}
          {(category === "ALL" || category === "DEDUCTIONS" || category === "TAX_TDS") && (
            <Section10_10dLipCapCard />
          )}

          {/* Feature 352 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80uDisabilityCard />
          )}

          {/* Feature 353 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80paProducerCompanyCard />
          )}

          {/* Feature 354 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194lcForeignBorrowingCard />
          )}

          {/* Feature 355 */}
          {(category === "ALL" || category === "DEDUCTIONS" || category === "TAX_TDS") && (
            <Section80ibaAffordableHousingCard />
          )}

          <Text style={s.batchHeader}>Features 336 - 345 (Start-Up Holiday, Withholding Hierarchy, 54GB, Reverse Mortgage, 194-P, 80JJAA, Rule 11UA, 194-IA Multi-Party, SGB Inheritance, POMIS-RD SIP)</Text>

          {/* Feature 336 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80iacStartupCard />
          )}

          {/* Feature 337 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <MultiTierWithholdingResolutionCard />
          )}

          {/* Feature 338 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54gbStartupEquityCard />
          )}

          {/* Feature 339 */}
          {(category === "ALL" || category === "TAX_TDS" || category === "DEDUCTIONS") && (
            <ReverseMortgageSection10_43Card />
          )}

          {/* Feature 340 */}
          {(category === "ALL" || category === "TAX_TDS" || category === "DEDUCTIONS") && (
            <Section194pSuperSeniorCard />
          )}

          {/* Feature 341 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80jjaaEmploymentCard />
          )}

          {/* Feature 342 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Rule11uaUnquotedSharesCard />
          )}

          {/* Feature 343 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194iaMultiPartySplitCard />
          )}

          {/* Feature 344 */}
          {(category === "ALL" || category === "SGB_BONDS" || category === "TAX_TDS") && (
            <SgbInheritanceTransmissionCard />
          )}

          {/* Feature 345 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <PomisToRdAutoSipCard />
          )}

          <Text style={s.batchHeader}>Features 326 - 335 (Royalty, E-Commerce, VDA Crypto, IFSC, JDA)</Text>

          {/* Feature 326 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80qqb80rrbRoyaltyCard />
          )}

          {/* Feature 327 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194oEcommerceCard />
          )}

          {/* Feature 328 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54dIndustrialAcquisitionCard />
          )}

          {/* Feature 329 */}
          {(category === "ALL" || category === "POST_OFFICE" || category === "DEDUCTIONS") && (
            <Nss87Section80ccaCard />
          )}

          {/* Feature 330 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194sCryptoTdsCard />
          )}

          {/* Feature 331 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80jjaWasteManagementCard />
          )}

          {/* Feature 332 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54gSezShiftingCard />
          )}

          {/* Feature 333 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194icJdaTdsCard />
          )}

          {/* Feature 334 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80laGiftCityCard />
          )}

          {/* Feature 335 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <PomisJointSplitCard />
          )}

          <Text style={[s.batchHeader, { marginTop: 24 }]}>Features 316 - 325</Text>

          {/* Feature 316 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80ggaScientificDonationCard />
          )}

          {/* Feature 317 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194laCompulsoryAcquisitionCard />
          )}

          {/* Feature 318 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80ttbSeniorInterestCard />
          )}

          {/* Feature 319 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54fProportionalCapitalGainsCard />
          )}

          {/* Feature 320 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <MsscMahilaSammanCard />
          )}

          {/* Feature 321 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194rPerksTdsCard />
          )}

          {/* Feature 322 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80ggb80ggcPoliticalDonationCard />
          )}

          {/* Feature 323 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194nCashWithdrawalCard />
          )}

          {/* Feature 324 */}
          {(category === "ALL" || category === "POST_OFFICE" || category === "DEDUCTIONS") && (
            <PosaSection10_15ExemptionCard />
          )}

          {/* Feature 325 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194baOnlineGamingCard />
          )}

          <Text style={[s.batchHeader, { marginTop: 24 }]}>Features 306 - 315</Text>

          {/* Feature 306 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80ddbCriticalIllnessCard />
          )}

          {/* Feature 307 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194ibMonthlyRentTdsCard />
          )}

          {/* Feature 308 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <SsyMarriageClosureCard />
          )}

          {/* Feature 309 */}
          {(category === "ALL" || category === "TAX_TDS" || category === "SGB_BONDS") && (
            <Section54ecIssuerMatrixCard />
          )}

          {/* Feature 310 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194kMfDividendTdsCard />
          )}

          {/* Feature 311 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <PotdTenureComparisonCard />
          )}

          {/* Feature 312 */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80eEducationLoanCard />
          )}

          {/* Feature 313 */}
          {(category === "ALL" || category === "SGB_BONDS" || category === "TAX_TDS") && (
            <SgbGiftTaxationMatrixCard />
          )}

          {/* Feature 314 */}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194gLotteryCommissionCard />
          )}

          {/* Feature 315 */}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <PpfRule10PrematureClosureCard />
          )}

          <Text style={[s.batchHeader, { marginTop: 24 }]}>Features 296 - 305</Text>

          {/* Batch 296-305 Cards */}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80eeaAffordableHousingCard />
          )}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194mIndividualTdsCard />
          )}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <NscAccruedInterest80cCard />
          )}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section54vs54ecComparisonCard />
          )}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194iaSdvComparisonCard />
          )}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <ScssForm15hEligibilityCard />
          )}
          {(category === "ALL" || category === "SGB_BONDS") && (
            <SgbRbiPrematureRedemptionCard />
          )}
          {(category === "ALL" || category === "DEDUCTIONS") && (
            <Section80eebEvLoanInterestCard />
          )}
          {(category === "ALL" || category === "POST_OFFICE") && (
            <PordDefaultFeeCard />
          )}
          {(category === "ALL" || category === "TAX_TDS") && (
            <Section194qVs206c1hCard />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      maxWidth: 800,
      width: "100%",
      alignSelf: "center",
    },
    topNav: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerBadge: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
    },
    headerBadgeText: {
      color: "#10b981",
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.5,
    },
    title: {
      fontSize: 24,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 6,
    },
    subtitle: {
      fontSize: 13,
      color: colors.secondary,
      lineHeight: 18,
      marginBottom: 16,
    },
    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 8,
      marginBottom: 14,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
      padding: 0,
    },
    filterRow: {
      marginBottom: 16,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 8,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.secondary,
    },
    filterChipTextActive: {
      color: "#ffffff",
    },
    cardsSection: {
      marginTop: 8,
    },
    batchHeader: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 10,
      letterSpacing: 0.3,
    },
  });
