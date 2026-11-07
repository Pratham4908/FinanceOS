import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import {
  formatINR,
  formatCurrency,
  formatCompactINR,
  formatDateIndian,
  monthlyCashFlow,
  netWorth,
  totalAssets,
  totalLiabilities,
} from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { Transaction } from "@/lib/types";
import { BrandLogo } from "@/components/BrandLogo";
import { OnboardingModal } from "@/components/OnboardingModal";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { InteractiveBankCard } from "@/components/InteractiveBankCard";
import { CelebrationParticleEngine } from "@/components/CelebrationParticleEngine";
import { InteractiveFluidArcGauge } from "@/components/InteractiveFluidArcGauge";
import { InteractiveMoneylyBarChart } from "@/components/InteractiveMoneylyBarChart";
import { StealthCalculatorModal } from "@/components/StealthCalculatorModal";
import { MagneticPullRefresh } from "@/components/MagneticPullRefresh";
import { AppUpdateModal } from "@/components/AppUpdateModal";
import { AmbientMoodPill } from "@/components/AmbientMoodPill";
import { StreakWheelPill } from "@/components/StreakWheelPill";
import { ScratchCardPill } from "@/components/ScratchCardPill";
import { SaverXpPill } from "@/components/SaverXpPill";
import { DailyHabitChecklistCard } from "@/components/DailyHabitChecklistCard";
import { BadgeShowcaseShelf } from "@/components/BadgeShowcaseShelf";
import { NoSpendCalendarHeatmapCard } from "@/components/NoSpendCalendarHeatmapCard";
import { WellnessRadarModal } from "@/components/WellnessRadarModal";
import { SocialSavingsArenaCard } from "@/components/SocialSavingsArenaCard";
import { SpendingLeakRadarCard } from "@/components/SpendingLeakRadarCard";
import { CashflowForecastCard } from "@/components/CashflowForecastCard";
import { RoundUpVaultCard } from "@/components/RoundUpVaultCard";
import { EmergencyRunwayCard } from "@/components/EmergencyRunwayCard";
import { SubscriptionRenewalCard } from "@/components/SubscriptionRenewalCard";
import { BullionVaultCard } from "@/components/BullionVaultCard";
import { SgbTrackerCard } from "@/components/SgbTrackerCard";
import { CreditCardGraceOptimizerCard } from "@/components/CreditCardGraceOptimizerCard";
import { MerchantCashbackScannerCard } from "@/components/MerchantCashbackScannerCard";
import { PeerCohortBenchmarkCard } from "@/components/PeerCohortBenchmarkCard";
import { VampireDrainDetectorCard } from "@/components/VampireDrainDetectorCard";
import { UpiFraudRadarCard } from "@/components/UpiFraudRadarCard";
import { BudgetAllocationCard } from "@/components/BudgetAllocationCard";
import { EpfProjectorCard } from "@/components/EpfProjectorCard";
import { FdLadderingCard } from "@/components/FdLadderingCard";
import { InsuranceHlvCard } from "@/components/InsuranceHlvCard";
import { PpfCalculatorCard } from "@/components/PpfCalculatorCard";
import { CreditCardRewardValuationCard } from "@/components/CreditCardRewardValuationCard";
import { HealthInsuranceTopUpCard } from "@/components/HealthInsuranceTopUpCard";
import { FuelArbitrageCard } from "@/components/FuelArbitrageCard";
import { ScssCard } from "@/components/ScssCard";
import { PostalSavingsSuiteCard } from "@/components/PostalSavingsSuiteCard";
import { HighYieldSavingsCard } from "@/components/HighYieldSavingsCard";
import { OverdraftArbitrageCard } from "@/components/OverdraftArbitrageCard";
import { RealEstateReitCard } from "@/components/RealEstateReitCard";
import { SolarSuryaGharCard } from "@/components/SolarSuryaGharCard";
import { VehicleTcoCard } from "@/components/VehicleTcoCard";
import { WeddingBudgetAllocatorCard } from "@/components/WeddingBudgetAllocatorCard";
import { NoCostEmiCard } from "@/components/NoCostEmiCard";
import { ForexInwardRemittanceCard } from "@/components/ForexInwardRemittanceCard";
import { GoldComparisonCard } from "@/components/GoldComparisonCard";
import { HomeLoanTransferCard } from "@/components/HomeLoanTransferCard";
import { IpoGmpRadarCard } from "@/components/IpoGmpRadarCard";
import { SgbSecondaryArbitrageCard } from "@/components/SgbSecondaryArbitrageCard";
import { DirectVsRegularMfCard } from "@/components/DirectVsRegularMfCard";
import { SsyVsMfCard } from "@/components/SsyVsMfCard";
import { CardMilestoneTrackerCard } from "@/components/CardMilestoneTrackerCard";
import { GstThresholdCard } from "@/components/GstThresholdCard";
import { SipStepUpAcceleratorCard } from "@/components/SipStepUpAcceleratorCard";
import { LeaveEncashmentPill } from "@/components/LeaveEncashmentPill";
import { Form15SentinelPill } from "@/components/Form15SentinelPill";
import { TaxGainHarvestingPill } from "@/components/TaxGainHarvestingPill";
import { RdCalculatorCard } from "@/components/RdCalculatorCard";
import { CreditCardCashAdvanceCard } from "@/components/CreditCardCashAdvanceCard";
import { Section80eeaPill } from "@/components/Section80eeaPill";
import { Section54CapitalGainsCard } from "@/components/Section54CapitalGainsCard";
import { Section54ecBondsCard } from "@/components/Section54ecBondsCard";
import { SwpRetirementCard } from "@/components/SwpRetirementCard";
import { BuyVsRentCompassCard } from "@/components/BuyVsRentCompassCard";
import { SgbRbiRedemptionCard } from "@/components/SgbRbiRedemptionCard";
import { AdvanceTaxForecasterCard } from "@/components/AdvanceTaxForecasterCard";
import { CreditScoreHealthCard } from "@/components/CreditScoreHealthCard";
import { NpsSection80ccdCard } from "@/components/NpsSection80ccdCard";
import { DividendTaxTrackerCard } from "@/components/DividendTaxTrackerCard";
import { SftTransactionRadarCard } from "@/components/SftTransactionRadarCard";
import { EvSection80eebCard } from "@/components/EvSection80eebCard";
import { CenturyTripleComparisonCard } from "@/components/CenturyTripleComparisonCard";
import { FinancialMasteryDashboardCard } from "@/components/FinancialMasteryDashboardCard";
import { CriticalIllness80ddbPill } from "@/components/CriticalIllness80ddbPill";
import { P2pLendingCard } from "@/components/P2pLendingCard";
import { CorporateFdCard } from "@/components/CorporateFdCard";
import { TollFuelSurchargeCard } from "@/components/TollFuelSurchargeCard";
import { DisabilityTaxShieldPill } from "@/components/DisabilityTaxShieldPill";
import { SgbTaxArbitrageCard } from "@/components/SgbTaxArbitrageCard";
import { CbdcDigitalRupeeCard } from "@/components/CbdcDigitalRupeeCard";
import { Charity80gCard } from "@/components/Charity80gCard";
import { FnoTaxAuditCard } from "@/components/FnoTaxAuditCard";
import { CryptoTaxSentinelCard } from "@/components/CryptoTaxSentinelCard";
import { BankLockerInsuranceCard } from "@/components/BankLockerInsuranceCard";
import { StipendTaxExemptionCard } from "@/components/StipendTaxExemptionCard";
import { Section80ggaPill } from "@/components/Section80ggaPill";
import { CardLoungeSpendCard } from "@/components/CardLoungeSpendCard";
import { GratuityLegalSafeguardCard } from "@/components/GratuityLegalSafeguardCard";
import { ApyPensionCard } from "@/components/ApyPensionCard";
import { PotdVsTaxSaverFdCard } from "@/components/PotdVsTaxSaverFdCard";
import { MsscCard } from "@/components/MsscCard";
import { PreventiveCheckup80dCard } from "@/components/PreventiveCheckup80dCard";
import { FrsbRbiBondCard } from "@/components/FrsbRbiBondCard";
import { CreditCardChargebackCard } from "@/components/CreditCardChargebackCard";
import { SovereignStripsCard } from "@/components/SovereignStripsCard";
import { SpecialAllowancesPill } from "@/components/SpecialAllowancesPill";
import { BharatBondEtfCard } from "@/components/BharatBondEtfCard";
import { PmvvyPensionCard } from "@/components/PmvvyPensionCard";
import { Section80eePill } from "@/components/Section80eePill";
import { UnlistedSharesTaxCard } from "@/components/UnlistedSharesTaxCard";
import { PomisVsScssCard } from "@/components/PomisVsScssCard";
import { LtcCashVoucherCard } from "@/components/LtcCashVoucherCard";
import { SovereignGreenBondsCard } from "@/components/SovereignGreenBondsCard";
import { StampDutySection80cCard } from "@/components/StampDutySection80cCard";
import { Section194rPerksCard } from "@/components/Section194rPerksCard";
import { IndexFundAlphaDrainCard } from "@/components/IndexFundAlphaDrainCard";
import { CardBalanceTransferCard } from "@/components/CardBalanceTransferCard";
import { KvpVsPotdCard } from "@/components/KvpVsPotdCard";
import { Section194cCard } from "@/components/Section194cCard";
import { SgbAccruedInterestCard } from "@/components/SgbAccruedInterestCard";
import { HealthInsuranceNcbCard } from "@/components/HealthInsuranceNcbCard";
import { EvLoanVsAutoLoanCard } from "@/components/EvLoanVsAutoLoanCard";
import { PpfBlockExtensionCard } from "@/components/PpfBlockExtensionCard";
import { CardDccDefenseCard } from "@/components/CardDccDefenseCard";
import { PordVsBankRdCard } from "@/components/PordVsBankRdCard";
import { TermInsurancePayoutCard } from "@/components/TermInsurancePayoutCard";
import { CbdcOfflineCard } from "@/components/CbdcOfflineCard";
import { Section194jCard } from "@/components/Section194jCard";
import { GoldMonetizationCard } from "@/components/GoldMonetizationCard";
import { EpfVpfTaxableCard } from "@/components/EpfVpfTaxableCard";
import { AffordableHousingStackCard } from "@/components/AffordableHousingStackCard";
import { CardMccRewardCard } from "@/components/CardMccRewardCard";
import { StpVolatilityDampenerCard } from "@/components/StpVolatilityDampenerCard";
import { SeniorCitizen194pPill } from "@/components/SeniorCitizen194pPill";
import { CashPenalty269stCard } from "@/components/CashPenalty269stCard";
import { RbiAuctionBiddingCard } from "@/components/RbiAuctionBiddingCard";
import { InsuranceSection10_10dCard } from "@/components/InsuranceSection10_10dCard";
import { SgbBudget2024Card } from "@/components/SgbBudget2024Card";
import { SsyMilestoneCard } from "@/components/SsyMilestoneCard";
import { Section194iRentCard } from "@/components/Section194iRentCard";
import { EdliInsuranceCard } from "@/components/EdliInsuranceCard";
import { ReverseMortgageCard } from "@/components/ReverseMortgageCard";
import { Section194mCard } from "@/components/Section194mCard";
import { NscReinvestmentCard } from "@/components/NscReinvestmentCard";
import { HealthOpdCoverCard } from "@/components/HealthOpdCoverCard";
import { CorporateNpsCard } from "@/components/CorporateNpsCard";
import { MfTaxationBudget2024Card } from "@/components/MfTaxationBudget2024Card";
import { SgbExDateTradingCard } from "@/components/SgbExDateTradingCard";
import { MedicalExpenditure80dCard } from "@/components/MedicalExpenditure80dCard";
import { Section194oEcomCard } from "@/components/Section194oEcomCard";
import { PomisJointLimitCard } from "@/components/PomisJointLimitCard";
import { VrsTaxExemptionCard } from "@/components/VrsTaxExemptionCard";
import { ForeignTravelTcsCard } from "@/components/ForeignTravelTcsCard";
import { PpfLoanArbitrageCard } from "@/components/PpfLoanArbitrageCard";
import { MwpActInsuranceCard } from "@/components/MwpActInsuranceCard";
import { Section54fCap10CrCard } from "@/components/Section54fCap10CrCard";
import { ArbitrageVsLiquidCard } from "@/components/ArbitrageVsLiquidCard";
import { ScssEnhancedCard } from "@/components/ScssEnhancedCard";
import { Section194nCashCard } from "@/components/Section194nCashCard";
import { PpfPartialWithdrawalCard } from "@/components/PpfPartialWithdrawalCard";
import { NpsTier1Section80ccd1bCard } from "@/components/NpsTier1Section80ccd1bCard";
import { MotorInsuranceDefenseCard } from "@/components/MotorInsuranceDefenseCard";
import { MfDividend194kCard } from "@/components/MfDividend194kCard";
import { Eps95HigherPensionCard } from "@/components/Eps95HigherPensionCard";
import { Section194iaPropertyCard } from "@/components/Section194iaPropertyCard";
import { ScssExtensionBlockCard } from "@/components/ScssExtensionBlockCard";
import { SgrbSecondaryYieldCard } from "@/components/SgrbSecondaryYieldCard";
import { PotdPrematureCard } from "@/components/PotdPrematureCard";
import { Section194laCompensationCard } from "@/components/Section194laCompensationCard";
import { SsyPrematureCard } from "@/components/SsyPrematureCard";
import { CriticalIllness80ddbCard } from "@/components/CriticalIllness80ddbCard";
import { Sgb5thYearRbiExitCard } from "@/components/Sgb5thYearRbiExitCard";
import { Section194eeNssCard } from "@/components/Section194eeNssCard";
import { Epf5YearContinuousServiceCard } from "@/components/Epf5YearContinuousServiceCard";
import { SgbNominationCard } from "@/components/SgbNominationCard";
import { Section194daLifeInsuranceCard } from "@/components/Section194daLifeInsuranceCard";
import { Form15g15hSentinelCard } from "@/components/Form15g15hSentinelCard";
import { ScssSpouseJointCard } from "@/components/ScssSpouseJointCard";
import { Section194iaMilestoneCard } from "@/components/Section194iaMilestoneCard";
import { MsscSavingsCard } from "@/components/MsscSavingsCard";
import { DisabilitySection80uCard } from "@/components/DisabilitySection80uCard";
import { SgbGiftTaxationCard } from "@/components/SgbGiftTaxationCard";
import { Section194rPerquisiteCard } from "@/components/Section194rPerquisiteCard";
import { PpfMinorGuardianCard } from "@/components/PpfMinorGuardianCard";
import { Section194sCryptoCard } from "@/components/Section194sCryptoCard";
import { KvpPrematureCard } from "@/components/KvpPrematureCard";
import { Section206abNonFilerCard } from "@/components/Section206abNonFilerCard";
import { SgbExtendedPrematureCard } from "@/components/SgbExtendedPrematureCard";
import { Section194cContractorCard } from "@/components/Section194cContractorCard";
import { SsyHigherEducationCard } from "@/components/SsyHigherEducationCard";
import { Section80ggaResearchCard } from "@/components/Section80ggaResearchCard";
import { SgbCleanDirtyExchangeCard } from "@/components/SgbCleanDirtyExchangeCard";
import { Section194jSplitCard } from "@/components/Section194jSplitCard";
import { PomisPrematureCard } from "@/components/PomisPrematureCard";
import { PoliticalContributionCard } from "@/components/PoliticalContributionCard";
import { SgbLoanCollateralCard } from "@/components/SgbLoanCollateralCard";
import { Section194iaJointPartiesCard } from "@/components/Section194iaJointPartiesCard";
import { ScssDefenceRetireeCard } from "@/components/ScssDefenceRetireeCard";
import { Section194iaIncidentalCard } from "@/components/Section194iaIncidentalCard";
import { SgbSecondaryHoldingCard } from "@/components/SgbSecondaryHoldingCard";
import { SsyNriStatusCard } from "@/components/SsyNriStatusCard";
import { RoyaltyDeduction80qqb80rrbCard } from "@/components/RoyaltyDeduction80qqb80rrbCard";
import { Section194baOnlineGamingCard } from "@/components/Section194baOnlineGamingCard";
import { PomisJointTransferCard } from "@/components/PomisJointTransferCard";
import { StampDutyRegistration80cCard } from "@/components/StampDutyRegistration80cCard";
import { SgbTrancheCalendarCard } from "@/components/SgbTrancheCalendarCard";
import { Section206c1hGoodsTcsCard } from "@/components/Section206c1hGoodsTcsCard";
import { Section54ecSentinelCard } from "@/components/Section54ecSentinelCard";
import { Section194ibRentTdsCard } from "@/components/Section194ibRentTdsCard";
import { SeniorSection80ttbCard } from "@/components/SeniorSection80ttbCard";
import { SgbJointHoldingTaxCard } from "@/components/SgbJointHoldingTaxCard";
import { Section194icJdaCard } from "@/components/Section194icJdaCard";
import { EpfRule9dTaxSplitCard } from "@/components/EpfRule9dTaxSplitCard";
import { PomisToRdCompoundingCard } from "@/components/PomisToRdCompoundingCard";
import { Section80eebEvLoanCard } from "@/components/Section80eebEvLoanCard";
import { Section194qGoodsPurchaseCard } from "@/components/Section194qGoodsPurchaseCard";
import { Section80eeaHousingCard } from "@/components/Section80eeaHousingCard";
import { SgbExtendedMaturityCard } from "@/components/SgbExtendedMaturityCard";
import { Section194mPersonalPaymentCard } from "@/components/Section194mPersonalPaymentCard";
import { ScssThreeYearExtensionCard } from "@/components/ScssThreeYearExtensionCard";
import { Section80dPreventiveCheckupCard } from "@/components/Section80dPreventiveCheckupCard";
import { SgbVsPhysicalGoldArbitrageCard } from "@/components/SgbVsPhysicalGoldArbitrageCard";
import { Section194nCashWithdrawalCard } from "@/components/Section194nCashWithdrawalCard";
import { SsyDefaultRevivalCard } from "@/components/SsyDefaultRevivalCard";
import { Section80ccd1bNpsStackCard } from "@/components/Section80ccd1bNpsStackCard";
import { PpfMaturityExtensionCard } from "@/components/PpfMaturityExtensionCard";
import { Section194iaRuralLandCard } from "@/components/Section194iaRuralLandCard";
import { SsyMultiGirlChildCard } from "@/components/SsyMultiGirlChildCard";
import { SgbItrScheduleDisclosureCard } from "@/components/SgbItrScheduleDisclosureCard";
import { ScssSection194aTdsFloorCard } from "@/components/ScssSection194aTdsFloorCard";
import { Section80dSeniorMedicalExpenseCard } from "@/components/Section80dSeniorMedicalExpenseCard";
import { Section194iaForm26qbLateFeeCard } from "@/components/Section194iaForm26qbLateFeeCard";
import { SgbGiftToNonRelativeCard } from "@/components/SgbGiftToNonRelativeCard";
import { PomisUnclaimedInterestCard } from "@/components/PomisUnclaimedInterestCard";
import { CorporateNpsSection80ccd2Card } from "@/components/CorporateNpsSection80ccd2Card";
import { Section194oEcommerceCard } from "@/components/Section194oEcommerceCard";
import { PpfLoanFacilityCard } from "@/components/PpfLoanFacilityCard";
import { ScssDeceasedClaimCard } from "@/components/ScssDeceasedClaimCard";
import { Section194rPerquisiteTdsCard } from "@/components/Section194rPerquisiteTdsCard";
import { SsyHigherEducationWithdrawalCard } from "@/components/SsyHigherEducationWithdrawalCard";
import { Section194sCryptoTdsCard } from "@/components/Section194sCryptoTdsCard";
import { SgbDematConversionCard } from "@/components/SgbDematConversionCard";
import { Section80ggRentDeductionCard } from "@/components/Section80ggRentDeductionCard";
import { PotdTimeDepositCard } from "@/components/PotdTimeDepositCard";
import { Section206abPenalTdsCard } from "@/components/Section206abPenalTdsCard";
import { MsscMahilaSammanCard } from "@/components/MsscMahilaSammanCard";
import { Section194laCompulsoryAcquisitionCard } from "@/components/Section194laCompulsoryAcquisitionCard";
import { Section54fExemptionCard } from "@/components/Section54fExemptionCard";
import { Fmv2001StampDutyCapCard } from "@/components/Fmv2001StampDutyCapCard";
import { ScssVsNscComparisonCard } from "@/components/ScssVsNscComparisonCard";
import { Section80dMultiGenStackCard } from "@/components/Section80dMultiGenStackCard";
import { Section194aBankFdThresholdCard } from "@/components/Section194aBankFdThresholdCard";
import { SgbCapitalLossSetoffCard } from "@/components/SgbCapitalLossSetoffCard";
import { SsyNriBanClosureCard } from "@/components/SsyNriBanClosureCard";
import { Section80ggaResearchDonationCard } from "@/components/Section80ggaResearchDonationCard";
import { Section194eSportsmanTdsCard } from "@/components/Section194eSportsmanTdsCard";
import { PpfAccountTransferCard } from "@/components/PpfAccountTransferCard";
import { Section54ecBondExemptionCard } from "@/components/Section54ecBondExemptionCard";
import { Section194iaMultiPartyCard } from "@/components/Section194iaMultiPartyCard";
import { SgbCouponTdsExemptionCard } from "@/components/SgbCouponTdsExemptionCard";
import { ScssSpouseJointCeilingCard } from "@/components/ScssSpouseJointCeilingCard";
import { Section80eeFirstHomeLoanCard } from "@/components/Section80eeFirstHomeLoanCard";
import { Section194nNonFilerCashCard } from "@/components/Section194nNonFilerCashCard";
import { PordAdvanceRebateLoanCard } from "@/components/PordAdvanceRebateLoanCard";
import { Ssy15YrDeposit21YrMaturityCard } from "@/components/Ssy15YrDeposit21YrMaturityCard";
import { Section194daNetIncomeTdsCard } from "@/components/Section194daNetIncomeTdsCard";
import { PpfDeceasedClaimCard } from "@/components/PpfDeceasedClaimCard";
import { Nps80ccd1bOptimizerCard } from "@/components/Nps80ccd1bOptimizerCard";
import { Section194cTransporterCard } from "@/components/Section194cTransporterCard";
import { PomisMonthlyIncomeCard } from "@/components/PomisMonthlyIncomeCard";
import { Section54bAgriculturalCard } from "@/components/Section54bAgriculturalCard";
import { Section194jDualRateCard } from "@/components/Section194jDualRateCard";
import { KvpDoublingTenureCard } from "@/components/KvpDoublingTenureCard";
import { Section80u80ddDisabilityCard } from "@/components/Section80u80ddDisabilityCard";
import { SgbSecondaryDiscountCard } from "@/components/SgbSecondaryDiscountCard";
import { Section194hCommissionTdsCard } from "@/components/Section194hCommissionTdsCard";
import { ApyPensionTiersCard } from "@/components/ApyPensionTiersCard";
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
import { WeeklyWrapPill } from "@/components/WeeklyWrapPill";
import { FinancialCopilotFloatingPill } from "@/components/FinancialCopilotFloatingPill";
import { TravelModePill } from "@/components/TravelModePill";
import { DebtPayoffPill } from "@/components/DebtPayoffPill";
import { StealthPeepShutter } from "@/components/StealthPeepShutter";
import { IncomeTaxPill } from "@/components/IncomeTaxPill";
import { FirePill } from "@/components/FirePill";
import { TaxHarvestPill } from "@/components/TaxHarvestPill";
import { InflationPill } from "@/components/InflationPill";
import { SalaryPill } from "@/components/SalaryPill";
import { LoanPrepaymentPill } from "@/components/LoanPrepaymentPill";
import { NpsPill } from "@/components/NpsPill";
import { SsyPill } from "@/components/SsyPill";
import { PresumptiveTaxPill } from "@/components/PresumptiveTaxPill";
import { GratuityPill } from "@/components/GratuityPill";
import { EducationGoalPill } from "@/components/EducationGoalPill";
import { checkForAppUpdate, AppUpdateManifest } from "@/lib/appUpdater";
import * as Haptics from "expo-haptics";

import {
  parseFinancialSMS,
  parseMultipleSMS,
  importParsedSMSAlert,
  importBatchSMSAlerts,
  checkClipboardForFinancialSMS,
  SAMPLE_INDIAN_SMS_PRESETS,
  SAMPLE_INDIAN_SMS_ALERTS,
  ParsedSMSAlert,
  BankSMSPreset,
} from "@/lib/smsTracker";

const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Bills & Utilities",
  "Transport",
  "Entertainment",
  "Health",
  "Rent",
  "Other",
];

const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Rental",
  "Gift",
  "Refund",
  "Other",
];

interface UndoState {
  message: string;
  txId?: string;
  snapshotTx?: Transaction;
  type: "add" | "delete";
}

export default function Home() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const {
    accounts,
    transactions,
    assets,
    liabilities,
    budgets,
    holdings,
    recurring,
    alerts,
    fixedDeposits,
    refreshTransactions,
    refreshAccounts,
    isPremium,
    subscriptionTier,
    isAutoSyncing,
    triggerFullFinancialSync,
    hasCompletedOnboarding,
    completeOnboarding,
    hideBalances,
    toggleHideBalances,
    addTransaction,
    deleteTransaction,
    addTransfer,
  } = useFinanceStore();

  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [liveClipboardAlert, setLiveClipboardAlert] = useState<ParsedSMSAlert | null>(null);

  // Undo Toast state
  const [undoToast, setUndoToast] = useState<UndoState | null>(null);

  // Fast Add Transaction Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("Food & Dining");
  const [txAccountId, setTxAccountId] = useState(accounts[0]?.id || "a1");
  const [txMerchant, setTxMerchant] = useState("");

  // Fast Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFromId, setTransferFromId] = useState(accounts[0]?.id || "a1");
  const [transferToId, setTransferToId] = useState(accounts[1]?.id || accounts[0]?.id || "a1");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");

  // Introducing Reminders Modal State
  const [showRemindersModal, setShowRemindersModal] = useState(false);

  // SMS Tracker & Auto-Sync Engine State
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsInput, setSmsInput] = useState("");
  const [parsedSms, setParsedSms] = useState<ParsedSMSAlert | null>(null);
  const [batchAlerts, setBatchAlerts] = useState<ParsedSMSAlert[]>([]);
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);
  const [clipboardBannerAlert, setClipboardBannerAlert] = useState<ParsedSMSAlert | null>(null);
  // In-App APK Auto-Update State
  const [updateManifest, setUpdateManifest] = useState<AppUpdateManifest | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showStealthCalculator, setShowStealthCalculator] = useState(false);
  const [showWellnessRadar, setShowWellnessRadar] = useState(false);

  // Visual Mockup Interactive States
  const [weeklyTab, setWeeklyTab] = useState<"expense" | "income">("expense");
  const [selectedWeek, setSelectedWeek] = useState("W44");
  const [autoPlan, setAutoPlan] = useState({
    rent: 40,
    groceries: 20,
    leisure: 15,
    savings: 15,
    investments: 10,
  });
  const [celebrationConfig, setCelebrationConfig] = useState<{
    visible: boolean;
    title: string;
    subtitle: string;
    rewardText: string;
  }>({
    visible: false,
    title: "Milestone Achieved! 🎉",
    subtitle: "You just unlocked a financial win!",
    rewardText: "+50 Saver XP Added",
  });
  const [dailyHabits, setDailyHabits] = useState({
    checkBalance: true,
    noZeroSpend: false,
  });

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good Morning";
    if (hr < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  useEffect(() => {
    void checkClipboardForFinancialSMS().then(setLiveClipboardAlert);
    // Silent check for app update on startup
    void checkForAppUpdate().then((res) => {
      if (res.updateAvailable && res.manifest) {
        setUpdateManifest(res.manifest);
        setShowUpdateModal(true);
      }
    }).catch(() => {});
  }, []);

  // Update default account selection when accounts change
  useEffect(() => {
    if (accounts.length > 0) {
      if (!txAccountId || !accounts.some((a) => a.id === txAccountId)) {
        setTxAccountId(accounts[0].id);
      }
      if (!transferFromId || !accounts.some((a) => a.id === transferFromId)) {
        setTransferFromId(accounts[0].id);
      }
      if (!transferToId || transferToId === transferFromId) {
        const other = accounts.find((a) => a.id !== transferFromId);
        if (other) setTransferToId(other.id);
      }
    }
  }, [accounts, txAccountId, transferFromId, transferToId]);

  // Auto-dismiss undo toast after 5 seconds
  useEffect(() => {
    if (!undoToast) return;
    const timer = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [undoToast]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshTransactions(),
        refreshAccounts(),
        triggerFullFinancialSync().catch(() => {}),
        checkClipboardForFinancialSMS().then(setLiveClipboardAlert).catch(() => {}),
        checkForAppUpdate().then((res) => {
          if (res.updateAvailable && res.manifest) {
            setUpdateManifest(res.manifest);
            setShowUpdateModal(true);
          }
        }).catch(() => {}),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const metrics = useMemo(() => {
    const nw = netWorth(accounts, assets, liabilities);
    const assetsTotal = totalAssets(accounts, assets);
    const liabilitiesTotal = totalLiabilities(accounts, liabilities);
    const cf = monthlyCashFlow(transactions, new Date());
    const savings = cf.income - cf.expenses;
    const savingsRate = cf.income ? (savings / cf.income) * 100 : 0;

    const investmentValue = holdings.reduce(
      (sum, h) => sum + h.quantity * h.currentPrice,
      0
    );

    const fdValue = (fixedDeposits && fixedDeposits.length > 0)
      ? fixedDeposits.reduce((sum, fd) => sum + fd.depositAmount, 0)
      : assets
          .filter((a) => a.type === "financial" || a.name.toLowerCase().includes("deposit") || a.name.toLowerCase().includes("fd"))
          .reduce((sum, a) => sum + a.currentValue, 0);

    const savingsAccounts = accounts.filter(
      (a) => a.name.toLowerCase().includes("savings") || a.name.toLowerCase().includes("vault")
    );
    const savingsPool = savingsAccounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);

    const cash = accounts
      .filter((a) => a.type !== "credit_card")
      .reduce((sum, a) => sum + Math.max(a.balance, 0), 0);

    const creditDebt = accounts
      .filter((a) => a.type === "credit_card" && a.balance < 0)
      .reduce((sum, a) => sum + Math.abs(a.balance), 0);

    // Budget progress metrics
    const totalBudget = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
    const budgetSpent = cf.expenses;
    const budgetPct = totalBudget > 0 ? Math.min(100, Math.round((budgetSpent / totalBudget) * 100)) : 0;
    const isOverBudget = totalBudget > 0 && budgetSpent > totalBudget;
    const isWatchBudget = totalBudget > 0 && !isOverBudget && budgetSpent / totalBudget >= 0.8;

    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysRemainingInMonth = Math.max(0, daysInMonth - now.getDate());

    const wellnessScore = Math.min(100, Math.max(54, Math.round(
      (cf.income > 0 ? Math.min(45, (savings / cf.income) * 100) : 25) +
      (totalBudget > 0 && !isOverBudget ? 30 : 15) +
      (creditDebt === 0 ? 25 : 12)
    )));

    return {
      nw,
      assetsTotal,
      liabilitiesTotal,
      income: cf.income,
      expenses: cf.expenses,
      savings,
      savingsRate,
      investmentValue,
      fdValue,
      savingsPool,
      cash,
      creditDebt,
      totalBudget,
      budgetSpent,
      budgetPct,
      isOverBudget,
      isWatchBudget,
      daysRemainingInMonth,
      wellnessScore,
    };
  }, [accounts, assets, liabilities, transactions, holdings, fixedDeposits, budgets]);

  const recent = useMemo(() => {
    return transactions
      .slice()
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 5);
  }, [transactions]);

  // Fast Transaction Submit Handler
  const handleSaveTransaction = async () => {
    const val = parseFloat(txAmount);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive amount.");
      return;
    }
    const targetAcc = accounts.find((a) => a.id === txAccountId) || accounts[0];
    if (!targetAcc) {
      Alert.alert("No Account", "Please add a bank account first.");
      return;
    }

    const newTx: Transaction = {
      id: "tx-" + Date.now(),
      accountId: targetAcc.id,
      amount: val,
      type: txType,
      category: txCategory,
      merchant: txMerchant.trim() || txCategory,
      paymentMethod: "UPI",
      date: new Date().toISOString(),
      source: "manual",
    };

    try {
      await addTransaction(newTx);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setShowAddModal(false);
      setTxAmount("");
      setTxMerchant("");

      // Trigger Undo Toast
      setUndoToast({
        message: `${txType === "expense" ? "Expense" : "Income"} of ${formatINR(val)} saved`,
        txId: newTx.id,
        snapshotTx: newTx,
        type: "add",
      });
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not save transaction");
    }
  };

  // Fast Transfer Submit Handler
  const handleSaveTransfer = async () => {
    const val = parseFloat(transferAmount);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }
    if (transferFromId === transferToId) {
      Alert.alert("Same Account", "Source and destination accounts must be different.");
      return;
    }

    try {
      await addTransfer(
        transferFromId,
        transferToId,
        val,
        transferNote.trim() || "Transfer between accounts"
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setShowTransferModal(false);
      setTransferAmount("");
      setTransferNote("");

      setUndoToast({
        message: `Transferred ${formatINR(val)} between accounts`,
        type: "add",
      });
    } catch (e: any) {
      Alert.alert("Transfer Error", e?.message || "Could not complete transfer");
    }
  };

  // Undo Handler
  const handleUndo = () => {
    if (!undoToast) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (undoToast.type === "add" && undoToast.txId) {
      deleteTransaction(undoToast.txId);
      setUndoToast(null);
      Alert.alert("Undone", "Transaction has been undone and balances restored.");
    } else if (undoToast.type === "delete" && undoToast.snapshotTx) {
      void addTransaction(undoToast.snapshotTx);
      setUndoToast(null);
      Alert.alert("Restored", "Deleted transaction has been restored.");
    }
  };

  // Live SMS Auto-Sync Handlers
  const handleScanClipboard = async () => {
    try {
      const clip = await checkClipboardForFinancialSMS();
      if (clip) {
        setClipboardBannerAlert(clip);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          "Bank SMS Detected!",
          `Found ${clip.bankName} alert: ${clip.type === "income" ? "+" : "-"}${formatINR(clip.amount)} at ${clip.merchant}. Tap 'Sync' to record.`,
          [
            { text: "Later", style: "cancel" },
            {
              text: "Sync Now",
              onPress: async () => {
                await importParsedSMSAlert(clip);
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setClipboardBannerAlert(null);
                Alert.alert("SMS Synced", `Logged ${clip.merchant} of ${formatINR(clip.amount)} to your ledger.`);
                await refresh();
              },
            },
          ]
        );
      } else {
        Alert.alert("Clipboard Scan", "No new transactional banking SMS found in clipboard.");
      }
    } catch {
      Alert.alert("Clipboard Scan", "Unable to read clipboard.");
    }
  };

  const handleParseSMS = (textToParse?: string) => {
    const raw = textToParse || smsInput;
    if (!raw.trim()) {
      setParsedSms(null);
      setBatchAlerts([]);
      return;
    }
    const multiple = parseMultipleSMS(raw);
    if (multiple.length > 1) {
      setBatchAlerts(multiple);
      setParsedSms(null);
    } else {
      const alertData = parseFinancialSMS(raw);
      setParsedSms(alertData);
      setBatchAlerts([]);
    }
  };

  const handleImportSMSAlert = async () => {
    if (!parsedSms) return;
    try {
      const targetAcc = accounts[0]?.id || "a1";
      const res = await importParsedSMSAlert(parsedSms, targetAcc);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (res.isDuplicate) {
        Alert.alert("Already Recorded", `This ${parsedSms.merchant} transaction is already present in your ledger.`);
      } else {
        Alert.alert("SMS Synced", `Added ${parsedSms.merchant} transaction of ${formatINR(parsedSms.amount)} to your ledger.`);
      }
      setShowSmsModal(false);
      setSmsInput("");
      setParsedSms(null);
      await refresh();
    } catch (e: any) {
      Alert.alert("Sync Error", e?.message || "Could not save SMS alert");
    }
  };

  const handleSyncBatchSMS = async () => {
    if (batchAlerts.length === 0) return;
    setIsBatchSyncing(true);
    try {
      const { importedCount, duplicateCount } = await importBatchSMSAlerts(batchAlerts);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "SMS Batch Sync Complete",
        `Successfully synchronized ${importedCount} transactions into your ledger${duplicateCount > 0 ? ` (${duplicateCount} duplicate alerts skipped)` : ""}.`
      );
      setShowSmsModal(false);
      setSmsInput("");
      setBatchAlerts([]);
      await refresh();
    } catch (e: any) {
      Alert.alert("Sync Error", e?.message || "Could not sync batch SMS transactions");
    } finally {
      setIsBatchSyncing(false);
    }
  };

  const getMerchantIcon = (merchantName?: string, category?: string) => {
    const m = (merchantName || "").toLowerCase();
    if (m.includes("swiggy") || m.includes("zomato") || category === "Food & Dining") return "fast-food-outline";
    if (m.includes("amazon") || m.includes("flipkart") || category === "Shopping") return "bag-handle-outline";
    if (m.includes("uber") || m.includes("ola") || category === "Transport") return "car-outline";
    if (m.includes("netflix") || m.includes("spotify") || category === "Entertainment") return "film-outline";
    if (m.includes("electricity") || m.includes("power") || category === "Bills & Utilities") return "flash-outline";
    if (category === "Salary" || m.includes("salary")) return "cash-outline";
    if (category === "Investments" || m.includes("sip")) return "trending-up-outline";
    if (category === "Transfer") return "swap-horizontal-outline";
    return "receipt-outline";
  };

  const hasAssetsOrLiabilities = assets.length > 0 || liabilities.length > 0;

  return (
    <View style={s.screen}>
      <MagneticPullRefresh onRefresh={refresh} refreshing={refreshing}>
        <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 8,
            paddingBottom: Math.max(insets.bottom, 20) + 90,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* ============================================================ */}
        {/* SCREENSHOT 1: GREETING & FINANCIAL WELLNESS SCORE            */}
        {/* ============================================================ */}
        <View style={s.screenshotHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.greetingText}>{greeting}, Alex</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
              <Pressable
                onPress={() => setShowWellnessRadar(true)}
                style={({ pressed }) => [s.wellnessPill, pressed && { opacity: 0.8 }]}
              >
                <View style={s.wellnessDot} />
                <Text style={s.wellnessText}>
                  Financial Wellness Score: <Text style={{ color: "#34D399", fontWeight: "900" }}>{metrics.wellnessScore}/100</Text>
                </Text>
                <Ionicons name="sparkles" size={11} color="#34D399" style={{ marginLeft: 4 }} />
              </Pressable>
              {/* Saver Level Up XP System (Feature 18) */}
              <SaverXpPill compact />
            </View>
          </View>

          <View style={s.topRightActions}>
            {/* Ambient Lighting Studio Pill (Feature 13) */}
            <AmbientMoodPill compact />

            {/* Daily Discipline Streak Wheel (Feature 16) */}
            <StreakWheelPill compact />

            {/* Mystery Milestone Scratch Cards (Feature 17) */}
            <ScratchCardPill compact />

            {/* Weekly Financial Wrap-Up Story Cards (Feature 25) */}
            <WeeklyWrapPill compact />

            {/* AI Financial Copilot Chat & Voice Assistant (Feature 29) */}
            <FinancialCopilotFloatingPill
              context={{
                cashBalance: metrics.cash,
                monthlyIncome: metrics.income,
                monthlyExpenses: metrics.expenses,
                savingsRate: metrics.savingsRate,
                wellnessScore: metrics.wellnessScore,
              }}
            />

            {/* Multi-Currency FX Converter & Travel Mode (Feature 30) */}
            <TravelModePill compact />

            {/* Debt Snowball vs Avalanche Accelerator (Feature 34) */}
            <DebtPayoffPill compact />

            {/* Privacy Stealth Peep-Hider (Feature 35) */}
            <StealthPeepShutter />

            {/* Income Tax Old vs New Regime Comparator (Feature 36) */}
            <IncomeTaxPill compact annualIncome={metrics.income * 12} />

            {/* Net Worth Velocity & Milestone Projection / FIRE Calculator (Feature 38) */}
            <FirePill compact currentNetWorth={metrics.investmentValue} monthlyExpense={metrics.expenses} />

            {/* Tax-Loss Harvesting Engine & Capital Gains Ledger (Feature 41) */}
            <TaxHarvestPill compact holdings={holdings} />

            {/* Real-Time Inflation Purchasing Power Erosion Simulator (Feature 43) */}
            <InflationPill compact cashBalance={metrics.cash} />

            {/* Salary Slips & Form 16 / TDS Deduction Intelligence (Feature 44) */}
            <SalaryPill compact annualSalary={metrics.income * 12} />

            {/* Loan Amortization Schedule & Prepayment Accelerator (Feature 48) */}
            <LoanPrepaymentPill compact totalDebt={metrics.liabilitiesTotal} />

            {/* National Pension System (NPS) Tier-1 Simulator (Feature 51) */}
            <NpsPill compact />

            {/* Sukanya Samriddhi Yojana (SSY) Vault & Compounding Matrix (Feature 53) */}
            <SsyPill compact />

            {/* Section 44ADA Presumptive Tax Calculator (Feature 57) */}
            <PresumptiveTaxPill compact />

            {/* Gratuity Terminal Separation Benefit Engine (Feature 59) */}
            <GratuityPill compact />

            {/* College & Higher Education Inflation Projector (Feature 71) */}
            <EducationGoalPill compact />

            {/* Leave Encashment Tax Exemption (Feature 79) */}
            <LeaveEncashmentPill compact />

            {/* Form 15G / 15H FD TDS Sentinel (Feature 82) */}
            <Form15SentinelPill compact />

            {/* Section 112A LTCG Tax Gain Harvesting (Feature 85) */}
            <TaxGainHarvestingPill compact />

            {/* Section 80EEA Affordable Housing Extra ₹1.5L Shield (Feature 88) */}
            <Section80eeaPill compact />

            {/* Section 80DDB Critical Illness Medical Deduction Shield (Feature 102) */}
            <CriticalIllness80ddbPill compact />

            {/* Section 80U / 80DD Disability & Dependent Care Tax Shield (Feature 106) */}
            <DisabilityTaxShieldPill compact />

            {/* Section 80GGA Scientific Research & Rural Development 100% Shield (Feature 114) */}
            <Section80ggaPill compact />

            {/* Section 10(14) Children Education & Hostel Allowance Exemption (Feature 124) */}
            <SpecialAllowancesPill compact />

            {/* Section 80EE First-Time Home Loan ₹50k Interest Shield (Feature 127) */}
            <Section80eePill compact />

            {/* Section 194P Senior Citizen 75+ ITR Exemption Sentinel (Feature 152) */}
            <SeniorCitizen194pPill compact />

            {/* Stealth Privacy Calculator Disguise Button (Feature 8) */}
            <Pressable
              style={s.stealthToggleBtn}
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setShowStealthCalculator(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Stealth Calculator Disguise"
            >
              <Ionicons name="shield-checkmark" size={17} color="#10B981" />
            </Pressable>

            {/* 1-Tap Privacy Control */}
            <Pressable
              style={s.privacyToggleBtn}
              onPress={toggleHideBalances}
              accessibilityRole="button"
              accessibilityLabel={hideBalances ? "Show balances" : "Hide balances"}
            >
              <Ionicons
                name={hideBalances ? "eye-off-outline" : "eye-outline"}
                size={18}
                color={hideBalances ? colors.gold : colors.text}
              />
            </Pressable>

            {/* Profile Avatar with PRO badge */}
            <Pressable
              style={s.avatarContainer}
              onPress={() => router.push("/settings" as any)}
              accessibilityRole="button"
              accessibilityLabel="User Profile & Settings"
            >
              <View style={s.avatarCircle}>
                <Ionicons name="person" size={17} color="#10B981" />
              </View>
              <View style={s.proTagBadge}>
                <Text style={s.proTagText}>PRO</Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* TOTAL BALANCE DISPLAY                                       */}
        {/* ============================================================ */}
        <View style={s.totalBalanceSection}>
          <Text style={s.totalBalanceLabel}>Total Net Worth</Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <AnimatedNumber
              value={metrics.nw}
              hide={hideBalances}
              style={s.totalBalanceNumber}
            />
          </View>
        </View>

        {/* ============================================================ */}
        {/* 3D INTERACTIVE BANK CARDS CAROUSEL (Feature 1 of 101)        */}
        {/* ============================================================ */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.cardCarouselContainer}
          snapToInterval={288}
          decelerationRate="fast"
        >
          {/* Card 1: Dutch Bangla Bank / VISA (Interactive 3D Flip) */}
          <InteractiveBankCard
            bankName="Dutch Bangla Bank"
            cardType="VISA"
            balance={accounts[0]?.balance ?? 7625.52}
            cardNumberMasked="•••• •••• •••• 2025"
            fullAccountNumber="0129 4821 9021 2025"
            securityCode="842"
            expiry="12/28"
            theme="emerald"
            hideBalances={hideBalances}
            onTransferPress={() => setShowTransferModal(true)}
          />

          {/* Card 2: Axis Bank Ltd / Platinum (Interactive 3D Flip) */}
          <InteractiveBankCard
            bankName="Axis Bank Ltd"
            cardType="RuPay"
            balance={accounts[1]?.balance ?? 5340.00}
            cardNumberMasked="•••• •••• •••• 4264"
            fullAccountNumber="4264 8812 5590 1920"
            securityCode="391"
            expiry="09/29"
            theme="titanium"
            hideBalances={hideBalances}
            onTransferPress={() => setShowTransferModal(true)}
          />

          {/* Card 3: Sync Bank SMS */}
          <Pressable
            style={[s.luxuryCard, s.cardAddDashed]}
            onPress={() => setShowSmsModal(true)}
          >
            <View style={s.cardAddCircle}>
              <Ionicons name="chatbubble-ellipses" size={24} color={colors.primary} />
            </View>
            <Text style={s.cardAddTitle}>Sync Bank SMS</Text>
            <Text style={s.cardAddSub}>Instant Transaction Extraction</Text>
          </Pressable>
        </ScrollView>

        {/* ============================================================ */}
        {/* SCREENSHOT 2: INTERACTIVE FLUID ARC GAUGE (Feature 3 of 101) */}
        {/* ============================================================ */}
        <InteractiveFluidArcGauge
          actualSpent={metrics.expenses || 13500}
          totalBudget={metrics.totalBudget || 30000}
          periodLabel="Sep, 2026"
          hideBalances={hideBalances}
          onAddSpendingPress={() => {
            setTxType("expense");
            setShowAddModal(true);
          }}
          onTopUpPress={() => setShowTransferModal(true)}
        />

        {/* ============================================================ */}
        {/* SCREENSHOT 3: INTERACTIVE MONEYLY EXPENSE SCRUB BAR CHART    */}
        {/* ============================================================ */}
        <InteractiveMoneylyBarChart
          incomeTotal={metrics.income || 52000}
          expenseTotal={metrics.expenses || 1952.77}
          hideBalances={hideBalances}
          onViewTransactions={() => {
            void Haptics.selectionAsync();
            router.push("/(tabs)/transactions");
          }}
        />

        {/* ============================================================ */}
        {/* DAILY FINANCIAL HABIT ROUTINE CHECKLIST (Feature 19)        */}
        {/* ============================================================ */}
        <DailyHabitChecklistCard />

        {/* ============================================================ */}
        {/* COLLECTIBLE BADGE SHOWCASE SHELF (Feature 20)               */}
        {/* ============================================================ */}
        <BadgeShowcaseShelf />

        {/* ============================================================ */}
        {/* NO-SPEND CHALLENGE CALENDAR HEATMAP (Feature 21)             */}
        {/* ============================================================ */}
        <NoSpendCalendarHeatmapCard />

        {/* ============================================================ */}
        {/* SOCIAL SAVINGS SQUAD ARENA (Feature 23)                      */}
        {/* ============================================================ */}
        <SocialSavingsArenaCard />

        {/* ============================================================ */}
        {/* SPENDING LEAK RADAR & DEDUCTION SENTINEL (Feature 24)        */}
        {/* ============================================================ */}
        <SpendingLeakRadarCard />

        {/* ============================================================ */}
        {/* CASH FLOW VELOCITY & MONTH-END FORECASTER (Feature 26)       */}
        {/* ============================================================ */}
        <CashflowForecastCard
          currentCash={metrics.cash}
          monthlyExpensesSoFar={metrics.expenses}
        />

        {/* ============================================================ */}
        {/* MICRO-INVESTING ROUND-UP VAULT (Feature 28)                  */}
        {/* ============================================================ */}
        <RoundUpVaultCard transactions={transactions} />

        {/* ============================================================ */}
        {/* EMERGENCY RUNWAY DEPTH METER (Feature 31)                    */}
        {/* ============================================================ */}
        <EmergencyRunwayCard
          liquidCash={metrics.cash}
          essentialExpenses={Math.round(metrics.expenses * 0.7)}
        />

        {/* ============================================================ */}
        {/* SUBSCRIPTION & AUTO-DEBIT SENTINEL (Feature 32)              */}
        {/* ============================================================ */}
        <SubscriptionRenewalCard />

        {/* ============================================================ */}
        {/* DIGITAL GOLD & BULLION VAULT (Feature 33)                    */}
        {/* ============================================================ */}
        <BullionVaultCard />

        {/* ============================================================ */}
        {/* SOVEREIGN GOLD BOND (SGB) TRANCHE TRACKER (Feature 46)        */}
        {/* ============================================================ */}
        <SgbTrackerCard />

        {/* ============================================================ */}
        {/* CREDIT CARD GRACE PERIOD & BILLING CYCLE OPTIMIZER (Feature 37) */}
        {/* ============================================================ */}
        <CreditCardGraceOptimizerCard />

        {/* ============================================================ */}
        {/* MERCHANT INTELLIGENCE & LOYALTY CASHBACK SCANNER (Feature 39) */}
        {/* ============================================================ */}
        <MerchantCashbackScannerCard transactions={transactions} />

        {/* ============================================================ */}
        {/* PEER FINANCIAL BENCHMARK & COHORT COMPARISON (Feature 40)    */}
        {/* ============================================================ */}
        <PeerCohortBenchmarkCard
          income={metrics.income}
          expenses={metrics.expenses}
          liquidCash={metrics.cash}
          investmentValue={metrics.investmentValue}
          totalDebt={metrics.liabilitiesTotal}
        />

        {/* ============================================================ */}
        {/* RECURRING EXPENSE AUDIT & VAMPIRE DRAIN SENTINEL (Feature 42) */}
        {/* ============================================================ */}
        <VampireDrainDetectorCard recurring={recurring} transactions={transactions} />

        {/* ============================================================ */}
        {/* UPI FRAUD RADAR & QR SENTINEL (Feature 45)                   */}
        {/* ============================================================ */}
        <UpiFraudRadarCard />

        {/* ============================================================ */}
        {/* 50/30/20 & ZERO-BASED BUDGET ALLOCATOR (Feature 47)          */}
        {/* ============================================================ */}
        <BudgetAllocationCard income={metrics.income} transactions={transactions} />

        {/* ============================================================ */}
        {/* EPF PASSBOOK & RETIREMENT COMPASS (Feature 49)               */}
        {/* ============================================================ */}
        <EpfProjectorCard initialBasicSalary={Math.round((metrics.income || 50000) * 0.4)} />

        {/* ============================================================ */}
        {/* FIXED DEPOSIT (FD) LADDERING ENGINE (Feature 50)             */}
        {/* ============================================================ */}
        <FdLadderingCard initialAmount={metrics.fdValue || 500000} />

        {/* ============================================================ */}
        {/* INSURANCE HUMAN LIFE VALUE (HLV) SENTINEL (Feature 52)       */}
        {/* ============================================================ */}
        <InsuranceHlvCard
          income={metrics.income * 12}
          totalDebt={metrics.liabilitiesTotal}
          liquidAssets={metrics.cash + metrics.investmentValue}
        />

        {/* ============================================================ */}
        {/* PUBLIC PROVIDENT FUND (PPF) 15-YR EEE VAULT (Feature 54)     */}
        {/* ============================================================ */}
        <PpfCalculatorCard />

        {/* ============================================================ */}
        {/* REWARD POINTS TO MILES & LUXURY HOTELS (Feature 55)          */}
        {/* ============================================================ */}
        <CreditCardRewardValuationCard />

        {/* ============================================================ */}
        {/* HEALTH INSURANCE SUPER TOP-UP OPTIMIZER (Feature 56)        */}
        {/* ============================================================ */}
        <HealthInsuranceTopUpCard />

        {/* ============================================================ */}
        {/* EV VS PETROL FUEL RUNNING COST ARBITRAGE (Feature 58)        */}
        {/* ============================================================ */}
        <FuelArbitrageCard />

        {/* ============================================================ */}
        {/* SENIOR CITIZEN SAVINGS SCHEME (SCSS) VAULT (Feature 60)      */}
        {/* ============================================================ */}
        <ScssCard />

        {/* ============================================================ */}
        {/* POSTAL SAVINGS SUITE (POMIS, NSC, KVP) (Features 61, 62, 63) */}
        {/* ============================================================ */}
        <PostalSavingsSuiteCard />

        {/* ============================================================ */}
        {/* HIGH-YIELD SAVINGS RADAR & TIER OPTIMIZER (Feature 64)       */}
        {/* ============================================================ */}
        <HighYieldSavingsCard />

        {/* ============================================================ */}
        {/* OVERDRAFT VS PREMATURE FD LIQUIDATION (Feature 65)           */}
        {/* ============================================================ */}
        <OverdraftArbitrageCard />

        {/* ============================================================ */}
        {/* REAL ESTATE YIELD & REIT SIMULATOR (Features 66 & 67)        */}
        {/* ============================================================ */}
        <RealEstateReitCard />

        {/* ============================================================ */}
        {/* PM SURYA GHAR ROOFTOP SOLAR ROI (Feature 68)                 */}
        {/* ============================================================ */}
        <SolarSuryaGharCard />

        {/* ============================================================ */}
        {/* VEHICLE DEPRECIATION & 5-YR TCO (Feature 69)                 */}
        {/* ============================================================ */}
        <VehicleTcoCard />

        {/* ============================================================ */}
        {/* WEDDING & MILESTONE BUDGET ALLOCATOR (Feature 70)             */}
        {/* ============================================================ */}
        <WeddingBudgetAllocatorCard />

        {/* ============================================================ */}
        {/* NO-COST EMI TRAP & GST OVERHEAD RADAR (Feature 72)           */}
        {/* ============================================================ */}
        <NoCostEmiCard />

        {/* ============================================================ */}
        {/* INWARD FOREX & FIRC REMITTANCE SENTINEL (Feature 73)         */}
        {/* ============================================================ */}
        <ForexInwardRemittanceCard />

        {/* ============================================================ */}
        {/* PHYSICAL VS DIGITAL VS ETF VS SGB GOLD COMPASS (Feature 74)  */}
        {/* ============================================================ */}
        <GoldComparisonCard />

        {/* ============================================================ */}
        {/* HOME LOAN BALANCE TRANSFER & REFINANCING (Feature 75)        */}
        {/* ============================================================ */}
        <HomeLoanTransferCard />

        {/* ============================================================ */}
        {/* IPO LISTING GAIN & GREY MARKET PREMIUM (GMP) (Feature 76)     */}
        {/* ============================================================ */}
        <IpoGmpRadarCard />

        {/* ============================================================ */}
        {/* SGB SECONDARY MARKET ARBITRAGE & YTM CALCULATOR (Feature 77)  */}
        {/* ============================================================ */}
        <SgbSecondaryArbitrageCard />

        {/* ============================================================ */}
        {/* DIRECT VS REGULAR MUTUAL FUND COMMISSION RADAR (Feature 78)  */}
        {/* ============================================================ */}
        <DirectVsRegularMfCard />

        {/* ============================================================ */}
        {/* SSY VS MUTUAL FUND 21-YEAR WEALTH COMPARATOR (Feature 80)     */}
        {/* ============================================================ */}
        <SsyVsMfCard />

        {/* ============================================================ */}
        {/* CREDIT CARD MILESTONE & ANNUAL FEE REVERSAL (Feature 81)      */}
        {/* ============================================================ */}
        <CardMilestoneTrackerCard />

        {/* ============================================================ */}
        {/* GST COMPOSITION & REGISTRATION THRESHOLD RADAR (Feature 83)   */}
        {/* ============================================================ */}
        <GstThresholdCard />

        {/* ============================================================ */}
        {/* STEP-UP SIP ACCELERATOR & TIME-TO-CROREPATHI (Feature 84)    */}
        {/* ============================================================ */}
        <SipStepUpAcceleratorCard />

        {/* ============================================================ */}
        {/* RECURRING DEPOSIT (RD) QUARTERLY COMPOUNDING & TDS (Feature 86)*/}
        {/* ============================================================ */}
        <RdCalculatorCard />

        {/* ============================================================ */}
        {/* CREDIT CARD CASH ADVANCE & ATM WITHDRAWAL TRAP (Feature 87)   */}
        {/* ============================================================ */}
        <CreditCardCashAdvanceCard />

        {/* ============================================================ */}
        {/* SECTION 54 / 54F RESIDENTIAL REINVESTMENT EXEMPTION (Feature 89)*/}
        {/* ============================================================ */}
        <Section54CapitalGainsCard />

        {/* ============================================================ */}
        {/* SECTION 54EC REC / PFC / NHAI 5-YEAR BONDS (Feature 90)       */}
        {/* ============================================================ */}
        <Section54ecBondsCard />

        {/* ============================================================ */}
        {/* MUTUAL FUND SWP RETIREMENT PENSION ENGINE (Feature 91)        */}
        {/* ============================================================ */}
        <SwpRetirementCard />

        {/* ============================================================ */}
        {/* BUY VS RENT 20-YEAR FINANCIAL FEASIBILITY COMPASS (Feature 92) */}
        {/* ============================================================ */}
        <BuyVsRentCompassCard />

        {/* ============================================================ */}
        {/* SGB PREMATURE RBI REDEMPTION WINDOW CALENDAR (Feature 93)     */}
        {/* ============================================================ */}
        <SgbRbiRedemptionCard />

        {/* ============================================================ */}
        {/* ADVANCE TAX INSTALLMENT & SECTION 234B/C SHIELD (Feature 94)  */}
        {/* ============================================================ */}
        <AdvanceTaxForecasterCard />

        {/* ============================================================ */}
        {/* CREDIT SCORE HEALTH & CUR UTILIZATION SENTINEL (Feature 95)   */}
        {/* ============================================================ */}
        <CreditScoreHealthCard />

        {/* ============================================================ */}
        {/* NPS SECTION 80CCD(1B) ADDITIONAL ₹50k TAX SHIELD (Feature 96) */}
        {/* ============================================================ */}
        <NpsSection80ccdCard />

        {/* ============================================================ */}
        {/* DIVIDEND TAX & SECTION 194 TDS SENTINEL (Feature 97)          */}
        {/* ============================================================ */}
        <DividendTaxTrackerCard />

        {/* ============================================================ */}
        {/* HIGH-VALUE SFT & AIS INCOME TAX RADAR (Feature 98)            */}
        {/* ============================================================ */}
        <SftTransactionRadarCard />

        {/* ============================================================ */}
        {/* EV LOAN SECTION 80EEB ₹1.5L INTEREST SHIELD (Feature 99)      */}
        {/* ============================================================ */}
        <EvSection80eebCard />

        {/* ============================================================ */}
        {/* CENTURY TRIPLE WEALTH: SSY VS PPF VS EQUITY (Feature 100)     */}
        {/* ============================================================ */}
        <CenturyTripleComparisonCard />

        {/* ============================================================ */}
        {/* FINANCIAL FREEDOM MASTERY - 101 FEATURES DASHBOARD (Feature 101)*/}
        {/* ============================================================ */}
        <FinancialMasteryDashboardCard />

        {/* ============================================================ */}
        {/* P2P LENDING RISK-ADJUSTED ARBITRAGE & NPA SHIELD (Feature 103)*/}
        {/* ============================================================ */}
        <P2pLendingCard />

        {/* ============================================================ */}
        {/* CORPORATE FD VS BANK FD SPREAD & CREDIT RISK (Feature 104)    */}
        {/* ============================================================ */}
        <CorporateFdCard />

        {/* ============================================================ */}
        {/* FASTAG TOLL & FUEL SURCHARGE WAIVER TRACKER (Feature 105)     */}
        {/* ============================================================ */}
        <TollFuelSurchargeCard />

        {/* ============================================================ */}
        {/* SGB CAPITAL GAINS TAX ARBITRAGE (Feature 107)                 */}
        {/* ============================================================ */}
        <SgbTaxArbitrageCard />

        {/* ============================================================ */}
        {/* DIGITAL RUPEE (e₹ - CBDC) WALLET PARITY (Feature 108)         */}
        {/* ============================================================ */}
        <CbdcDigitalRupeeCard />

        {/* ============================================================ */}
        {/* SECTION 80G CHARITABLE DONATIONS RADAR (Feature 109)          */}
        {/* ============================================================ */}
        <Charity80gCard />

        {/* ============================================================ */}
        {/* F&O TURNOVER & SECTION 44AB AUDIT SENTINEL (Feature 110)      */}
        {/* ============================================================ */}
        <FnoTaxAuditCard />

        {/* ============================================================ */}
        {/* CRYPTO 31.2% FLAT TAX & SECTION 194S TDS (Feature 111)        */}
        {/* ============================================================ */}
        <CryptoTaxSentinelCard />

        {/* ============================================================ */}
        {/* BANK LOCKER 100x LIABILITY & INSURANCE GAP RADAR (Feature 112)*/}
        {/* ============================================================ */}
        <BankLockerInsuranceCard />

        {/* ============================================================ */}
        {/* APPRENTICESHIP / INTERNSHIP STIPEND SEC 10(16) (Feature 113)  */}
        {/* ============================================================ */}
        <StipendTaxExemptionCard />

        {/* ============================================================ */}
        {/* CARD AIRPORT LOUNGE QUARTERLY SPEND TRACKER (Feature 115)     */}
        {/* ============================================================ */}
        <CardLoungeSpendCard />

        {/* ============================================================ */}
        {/* GRATUITY LEGAL SAFEGUARD CALCULATOR (Feature 116)            */}
        {/* ============================================================ */}
        <GratuityLegalSafeguardCard />

        {/* ============================================================ */}
        {/* ATAL PENSION YOJANA (APY) CALCULATOR (Feature 117)           */}
        {/* ============================================================ */}
        <ApyPensionCard />

        {/* ============================================================ */}
        {/* 5Y POTD VS BANK TAX SAVER FD COMPARATOR (Feature 118)        */}
        {/* ============================================================ */}
        <PotdVsTaxSaverFdCard />

        {/* ============================================================ */}
        {/* MAHILA SAMMAN CERTIFICATE (MSSC) (Feature 119)               */}
        {/* ============================================================ */}
        <MsscCard />

        {/* ============================================================ */}
        {/* 80D PREVENTIVE HEALTH CHECKUP SHIELD (Feature 120)          */}
        {/* ============================================================ */}
        <PreventiveCheckup80dCard />

        {/* ============================================================ */}
        {/* RBI FLOATING RATE SAVINGS BONDS (FRSB) (Feature 121)         */}
        {/* ============================================================ */}
        <FrsbRbiBondCard />

        {/* ============================================================ */}
        {/* RBI CREDIT CARD FRAUD CHARGEBACK SENTINEL (Feature 122)      */}
        {/* ============================================================ */}
        <CreditCardChargebackCard />

        {/* ============================================================ */}
        {/* SOVEREIGN STRIPS ZERO-COUPON YIELD ENGINE (Feature 123)     */}
        {/* ============================================================ */}
        <SovereignStripsCard />

        {/* ============================================================ */}
        {/* BHARAT BOND TARGET MATURITY ETF ENGINE (Feature 125)         */}
        {/* ============================================================ */}
        <BharatBondEtfCard />

        {/* ============================================================ */}
        {/* PM VAYA VANDANA YOJANA (PMVVY) PENSION (Feature 126)         */}
        {/* ============================================================ */}
        <PmvvyPensionCard />

        {/* ============================================================ */}
        {/* PRE-IPO & UNLISTED EQUITY TAX ENGINE (Feature 128)           */}
        {/* ============================================================ */}
        <UnlistedSharesTaxCard />

        {/* ============================================================ */}
        {/* POMIS VS SCSS COMPARATOR (Feature 129)                       */}
        {/* ============================================================ */}
        <PomisVsScssCard />

        {/* ============================================================ */}
        {/* LTC CASH VOUCHER 3X SPEND SHIELD (Feature 130)               */}
        {/* ============================================================ */}
        <LtcCashVoucherCard />

        {/* ============================================================ */}
        {/* SOVEREIGN GREEN BONDS & GREENIUM ENGINE (Feature 131)        */}
        {/* ============================================================ */}
        <SovereignGreenBondsCard />

        {/* ============================================================ */}
        {/* STAMP DUTY & REGISTRATION 80C CLAIM (Feature 132)            */}
        {/* ============================================================ */}
        <StampDutySection80cCard />

        {/* ============================================================ */}
        {/* SECTION 194R BUSINESS PERKS TDS SENTINEL (Feature 133)       */}
        {/* ============================================================ */}
        <Section194rPerksCard />

        {/* ============================================================ */}
        {/* ACTIVE FUND FEE DRAIN RADAR (Feature 134)                   */}
        {/* ============================================================ */}
        <IndexFundAlphaDrainCard />

        {/* ============================================================ */}
        {/* CREDIT CARD BALANCE TRANSFER APR SENTINEL (Feature 135)      */}
        {/* ============================================================ */}
        <CardBalanceTransferCard />

        {/* ============================================================ */}
        {/* KVP VS POTD DOUBLING HORIZON ENGINE (Feature 136)            */}
        {/* ============================================================ */}
        <KvpVsPotdCard />

        {/* ============================================================ */}
        {/* SECTION 194C CONTRACTOR TDS RADAR (Feature 137)              */}
        {/* ============================================================ */}
        <Section194cCard />

        {/* ============================================================ */}
        {/* SGB SECONDARY MARKET ACCRUED INTEREST (Feature 138)          */}
        {/* ============================================================ */}
        <SgbAccruedInterestCard />

        {/* ============================================================ */}
        {/* HEALTH INSURANCE NCB PRESERVATION SENTINEL (Feature 139)     */}
        {/* ============================================================ */}
        <HealthInsuranceNcbCard />

        {/* ============================================================ */}
        {/* EV LOAN 80EEB VS STANDARD AUTO LOAN SHIELD (Feature 140)     */}
        {/* ============================================================ */}
        <EvLoanVsAutoLoanCard />

        {/* ============================================================ */}
        {/* PPF 5-YEAR BLOCK EXTENSION OPTIMIZER (Feature 141)           */}
        {/* ============================================================ */}
        <PpfBlockExtensionCard />

        {/* ============================================================ */}
        {/* FOREIGN CARD DCC MARKUP DEFENSE (Feature 142)                */}
        {/* ============================================================ */}
        <CardDccDefenseCard />

        {/* ============================================================ */}
        {/* 5-YEAR POST OFFICE RD VS BANK RD (Feature 143)               */}
        {/* ============================================================ */}
        <PordVsBankRdCard />

        {/* ============================================================ */}
        {/* TERM INSURANCE ESCALATING MONTHLY PAYOUT (Feature 144)       */}
        {/* ============================================================ */}
        <TermInsurancePayoutCard />

        {/* ============================================================ */}
        {/* DIGITAL RUPEE OFFLINE P2P VAULT (Feature 145)                */}
        {/* ============================================================ */}
        <CbdcOfflineCard />

        {/* ============================================================ */}
        {/* SECTION 194J PROFESSIONAL & TECH TDS SENTINEL (Feature 146) */}
        {/* ============================================================ */}
        <Section194jCard />

        {/* ============================================================ */}
        {/* REVAMPED GOLD MONETIZATION SCHEME (R-GMS) (Feature 147)      */}
        {/* ============================================================ */}
        <GoldMonetizationCard />

        {/* ============================================================ */}
        {/* EPF / VPF RULE 9D TAXABLE BUCKET SHIELD (Feature 148)       */}
        {/* ============================================================ */}
        <EpfVpfTaxableCard />

        {/* ============================================================ */}
        {/* AFFORDABLE HOUSING DOUBLE-DEDUCTION STACK (Feature 149)      */}
        {/* ============================================================ */}
        <AffordableHousingStackCard />

        {/* ============================================================ */}
        {/* CARD MCC SURCHARGE & REWARD RADAR (Feature 150)             */}
        {/* ============================================================ */}
        <CardMccRewardCard />

        {/* ============================================================ */}
        {/* STP VOLATILITY DAMPENER & YIELD BUFFER (Feature 151)         */}
        {/* ============================================================ */}
        <StpVolatilityDampenerCard />

        {/* ============================================================ */}
        {/* SECTION 269ST CASH RECEIPT RADAR & 100% PENALTY (Feature 153)*/}
        {/* ============================================================ */}
        <CashPenalty269stCard />

        {/* ============================================================ */}
        {/* RBI RETAIL DIRECT PRIMARY SOVEREIGN AUCTION (Feature 154)   */}
        {/* ============================================================ */}
        <RbiAuctionBiddingCard />

        {/* ============================================================ */}
        {/* LIFE INSURANCE SECTION 10(10D) TAX SENTINEL (Feature 155)    */}
        {/* ============================================================ */}
        <InsuranceSection10_10dCard />

        {/* ============================================================ */}
        {/* SGB BUDGET 2024 TAX RULES MATRIX (Feature 156)              */}
        {/* ============================================================ */}
        <SgbBudget2024Card />

        {/* ============================================================ */}
        {/* SUKANYA SAMRIDDHI 21Y MILESTONE & WITHDRAWAL (Feature 157)  */}
        {/* ============================================================ */}
        <SsyMilestoneCard />

        {/* ============================================================ */}
        {/* SECTION 194-IB / 194-I RENT TDS RADAR (Feature 158)         */}
        {/* ============================================================ */}
        <Section194iRentCard />

        {/* ============================================================ */}
        {/* EPFO EDLI SOVEREIGN LIFE COVER (Feature 159)                */}
        {/* ============================================================ */}
        <EdliInsuranceCard />

        {/* ============================================================ */}
        {/* REVERSE MORTGAGE SECTION 10(43) ANNUITY (Feature 160)       */}
        {/* ============================================================ */}
        <ReverseMortgageCard />

        {/* ============================================================ */}
        {/* SECTION 194M HIGH-VALUE PAYMENT TDS (Feature 161)           */}
        {/* ============================================================ */}
        <Section194mCard />

        {/* ============================================================ */}
        {/* 5Y NSC VIII ISSUE DEEMED REINVESTMENT (Feature 162)         */}
        {/* ============================================================ */}
        <NscReinvestmentCard />

        {/* ============================================================ */}
        {/* HEALTH OPD & DENTAL CASHLESS RADAR (Feature 163)            */}
        {/* ============================================================ */}
        <HealthOpdCoverCard />

        {/* ============================================================ */}
        {/* CORPORATE NPS SECTION 80CCD(2) ARBITRAGE (Feature 164)      */}
        {/* ============================================================ */}
        <CorporateNpsCard />

        {/* ============================================================ */}
        {/* MUTUAL FUND TAX ENGINE POST-BUDGET 2024 (Feature 165)       */}
        {/* ============================================================ */}
        <MfTaxationBudget2024Card />

        {/* ============================================================ */}
        {/* SGB ACCRUED COUPON & EX-DATE TRADING (Feature 166)          */}
        {/* ============================================================ */}
        <SgbExDateTradingCard />

        {/* ============================================================ */}
        {/* SECTION 80D SENIOR MEDICAL BILL SHIELD (Feature 167)         */}
        {/* ============================================================ */}
        <MedicalExpenditure80dCard />

        {/* ============================================================ */}
        {/* SECTION 194-O E-COMMERCE 0.1% TDS RADAR (Feature 168)       */}
        {/* ============================================================ */}
        <Section194oEcomCard />

        {/* ============================================================ */}
        {/* POMIS JOINT ₹15 LAKH CEILING VAULT (Feature 169)            */}
        {/* ============================================================ */}
        <PomisJointLimitCard />

        {/* ============================================================ */}
        {/* VRS SECTION 10(10C) RETIREMENT EXEMPTION (Feature 170)      */}
        {/* ============================================================ */}
        <VrsTaxExemptionCard />

        {/* ============================================================ */}
        {/* FOREIGN TRAVEL TCS SECTION 206C(1G) RADAR (Feature 171)     */}
        {/* ============================================================ */}
        <ForeignTravelTcsCard />

        {/* ============================================================ */}
        {/* PPF LOAN AGAINST DEPOSIT ARBITRAGE (Feature 172)            */}
        {/* ============================================================ */}
        <PpfLoanArbitrageCard />

        {/* ============================================================ */}
        {/* MWP ACT 1874 CREDITOR IMMUNITY SHIELD (Feature 173)         */}
        {/* ============================================================ */}
        <MwpActInsuranceCard />

        {/* ============================================================ */}
        {/* SECTION 54F CAPITAL GAINS ₹10 CR CAP (Feature 174)          */}
        {/* ============================================================ */}
        <Section54fCap10CrCard />

        {/* ============================================================ */}
        {/* ARBITRAGE VS LIQUID FUND TAX SHIELD (Feature 175)           */}
        {/* ============================================================ */}
        <ArbitrageVsLiquidCard />

        {/* ============================================================ */}
        {/* SCSS ENHANCED ₹30 LAKH LIMIT & QUARTERLY YIELD (Feature 176) */}
        {/* ============================================================ */}
        <ScssEnhancedCard />

        {/* ============================================================ */}
        {/* SECTION 194N CASH WITHDRAWAL TDS SENTINEL (Feature 177)      */}
        {/* ============================================================ */}
        <Section194nCashCard />

        {/* ============================================================ */}
        {/* PPF 7TH YEAR PARTIAL WITHDRAWAL LIQUIDITY (Feature 178)     */}
        {/* ============================================================ */}
        <PpfPartialWithdrawalCard />

        {/* ============================================================ */}
        {/* NPS TIER-1 SECTION 80CCD(1B) ₹50K SHIELD (Feature 179)      */}
        {/* ============================================================ */}
        <NpsTier1Section80ccd1bCard />

        {/* ============================================================ */}
        {/* MOTOR VEHICLE THIRD-PARTY MANDATE DEFENSE (Feature 180)     */}
        {/* ============================================================ */}
        <MotorInsuranceDefenseCard />

        {/* ============================================================ */}
        {/* MUTUAL FUND DIVIDEND 194K TDS & SWP SHIELD (Feature 181)    */}
        {/* ============================================================ */}
        <MfDividend194kCard />

        {/* ============================================================ */}
        {/* EPS-95 HIGHER PENSION SUPREME COURT VERDICT (Feature 182)   */}
        {/* ============================================================ */}
        <Eps95HigherPensionCard />

        {/* ============================================================ */}
        {/* SECTION 194-IA PROPERTY PURCHASE 1% TDS (Feature 183)       */}
        {/* ============================================================ */}
        <Section194iaPropertyCard />

        {/* ============================================================ */}
        {/* SCSS 3-YEAR EXTENSION BLOCK OPTIMIZER (Feature 184)         */}
        {/* ============================================================ */}
        <ScssExtensionBlockCard />

        {/* ============================================================ */}
        {/* SOVEREIGN GREEN BONDS SECONDARY GREENIUM (Feature 185)       */}
        {/* ============================================================ */}
        <SgrbSecondaryYieldCard />

        {/* ============================================================ */}
        {/* POTD 5-YR LOCK-IN & PREMATURE PENALTY RULES (Feature 186)    */}
        {/* ============================================================ */}
        <PotdPrematureCard />

        {/* ============================================================ */}
        {/* SEC 194LA LAND ACQUISITION COMPENSATION TDS (Feature 187)    */}
        {/* ============================================================ */}
        <Section194laCompensationCard />

        {/* ============================================================ */}
        {/* SUKANYA SAMRIDDHI PREMATURE CLOSURE RULES (Feature 188)      */}
        {/* ============================================================ */}
        <SsyPrematureCard />

        {/* ============================================================ */}
        {/* SEC 80DDB CRITICAL ILLNESS DEDUCTIONS (Feature 189)          */}
        {/* ============================================================ */}
        <CriticalIllness80ddbCard />

        {/* ============================================================ */}
        {/* SGB 5TH YEAR RBI PREMATURE REDEMPTION EXIT (Feature 190)    */}
        {/* ============================================================ */}
        <Sgb5thYearRbiExitCard />

        {/* ============================================================ */}
        {/* SEC 194EE NSS WITHDRAWAL 20% TDS (Feature 191)               */}
        {/* ============================================================ */}
        <Section194eeNssCard />

        {/* ============================================================ */}
        {/* EPF 5-YEAR CONTINUOUS SERVICE TDS SENTINEL (Feature 192)     */}
        {/* ============================================================ */}
        <Epf5YearContinuousServiceCard />

        {/* ============================================================ */}
        {/* SGB NOMINATION & SUCCESSION TRANSMISSION RULES (Feature 193) */}
        {/* ============================================================ */}
        <SgbNominationCard />

        {/* ============================================================ */}
        {/* SEC 194DA INSURANCE MATURITY 5% NET TDS (Feature 194)        */}
        {/* ============================================================ */}
        <Section194daLifeInsuranceCard />

        {/* ============================================================ */}
        {/* FORM 15G / 15H SENIOR ZERO-TDS SENTINEL (Feature 195)        */}
        {/* ============================================================ */}
        <Form15g15hSentinelCard />

        {/* ============================================================ */}
        {/* SCSS SPOUSE-ONLY JOINT ACCOUNT RULES (Feature 196)           */}
        {/* ============================================================ */}
        <ScssSpouseJointCard />

        {/* ============================================================ */}
        {/* SEC 194-IA MILESTONE INSTALLMENT TDS (Feature 197)           */}
        {/* ============================================================ */}
        <Section194iaMilestoneCard />

        {/* ============================================================ */}
        {/* MAHILA SAMMAN SAVINGS CERTIFICATE (MSSC) (Feature 198)       */}
        {/* ============================================================ */}
        <MsscSavingsCard />

        {/* ============================================================ */}
        {/* SECTION 80U / 80DD DISABILITY SHIELD (Feature 199)           */}
        {/* ============================================================ */}
        <DisabilitySection80uCard />

        {/* ============================================================ */}
        {/* SGB GIFT & TRANSFER TAX SHIELD (Feature 200)                 */}
        {/* ============================================================ */}
        <SgbGiftTaxationCard />

        {/* ============================================================ */}
        {/* SECTION 194R BUSINESS PERQUISITES 10% TDS (Feature 201)      */}
        {/* ============================================================ */}
        <Section194rPerquisiteCard />

        {/* ============================================================ */}
        {/* PPF MINOR ACCOUNT CLUBBING & GUARDIAN CAP (Feature 202)      */}
        {/* ============================================================ */}
        <PpfMinorGuardianCard />

        {/* ============================================================ */}
        {/* SECTION 194S CRYPTO / VDA 1% TDS RADAR (Feature 203)         */}
        {/* ============================================================ */}
        <Section194sCryptoCard />

        {/* ============================================================ */}
        {/* KVP PREMATURE ENCASHMENT SCHEDULE (Feature 204)              */}
        {/* ============================================================ */}
        <KvpPrematureCard />

        {/* ============================================================ */}
        {/* SECTION 206AB / 206CCA NON-FILER HIGHER TDS (Feature 205)    */}
        {/* ============================================================ */}
        <Section206abNonFilerCard />

        {/* ============================================================ */}
        {/* SGB 6TH & 7TH-YR COUPON EXIT WINDOWS (Feature 206)           */}
        {/* ============================================================ */}
        <SgbExtendedPrematureCard />

        {/* ============================================================ */}
        {/* SEC 194C CONTRACTOR 1% VS 2% TDS RADAR (Feature 207)         */}
        {/* ============================================================ */}
        <Section194cContractorCard />

        {/* ============================================================ */}
        {/* SSY HIGHER EDUCATION 50% PARTIAL WITHDRAWAL (Feature 208)    */}
        {/* ============================================================ */}
        <SsyHigherEducationCard />

        {/* ============================================================ */}
        {/* SEC 80GGA SCIENTIFIC RESEARCH 100% DEDUCTION (Feature 209)   */}
        {/* ============================================================ */}
        <Section80ggaResearchCard />

        {/* ============================================================ */}
        {/* SGB CLEAN VS DIRTY PRICE ARBITRAGE (Feature 210)             */}
        {/* ============================================================ */}
        <SgbCleanDirtyExchangeCard />

        {/* ============================================================ */}
        {/* SEC 194J TECHNICAL 2% VS PROF 10% TDS (Feature 211)          */}
        {/* ============================================================ */}
        <Section194jSplitCard />

        {/* ============================================================ */}
        {/* POMIS PREMATURE DEDUCTION RADAR (Feature 212)                */}
        {/* ============================================================ */}
        <PomisPrematureCard />

        {/* ============================================================ */}
        {/* SEC 80GGB / 80GGC POLITICAL CONTRIBUTIONS (Feature 213)      */}
        {/* ============================================================ */}
        <PoliticalContributionCard />

        {/* ============================================================ */}
        {/* SGB LOAN COLLATERAL & 75% LTV MATRIX (Feature 214)           */}
        {/* ============================================================ */}
        <SgbLoanCollateralCard />

        {/* ============================================================ */}
        {/* SEC 194-IA JOINT PARTIES ALLOCATION (Feature 215)            */}
        {/* ============================================================ */}
        <Section194iaJointPartiesCard />

        {/* ============================================================ */}
        {/* SCSS DEFENCE RETIREE AGE 50 RULE (Feature 216)                */}
        {/* ============================================================ */}
        <ScssDefenceRetireeCard />

        {/* ============================================================ */}
        {/* SEC 194-IA INCIDENTAL COST AGGREGATOR (Feature 217)          */}
        {/* ============================================================ */}
        <Section194iaIncidentalCard />

        {/* ============================================================ */}
        {/* SGB SECONDARY MARKET 1Y HOLDING LTCG (Feature 218)           */}
        {/* ============================================================ */}
        <SgbSecondaryHoldingCard />

        {/* ============================================================ */}
        {/* SSY NRI STATUS LOSS & DEEMED CLOSURE (Feature 219)           */}
        {/* ============================================================ */}
        <SsyNriStatusCard />

        {/* ============================================================ */}
        {/* SEC 80QQB & 80RRB ROYALTY DEDUCTION (Feature 220)            */}
        {/* ============================================================ */}
        <RoyaltyDeduction80qqb80rrbCard />

        {/* ============================================================ */}
        {/* SEC 194BA ONLINE GAMING 30% TDS (Feature 221)                */}
        {/* ============================================================ */}
        <Section194baOnlineGamingCard />

        {/* ============================================================ */}
        {/* POMIS SINGLE TO JOINT CONVERSION (Feature 222)               */}
        {/* ============================================================ */}
        <PomisJointTransferCard />

        {/* ============================================================ */}
        {/* SEC 80C STAMP DUTY & 5Y CLAWBACK (Feature 223)               */}
        {/* ============================================================ */}
        <StampDutyRegistration80cCard />

        {/* ============================================================ */}
        {/* SGB TRANCHE RBI EXIT CALENDAR (Feature 224)                  */}
        {/* ============================================================ */}
        <SgbTrancheCalendarCard />

        {/* ============================================================ */}
        {/* SEC 206C(1H) GOODS TCS SENTINEL (Feature 225)                */}
        {/* ============================================================ */}
        <Section206c1hGoodsTcsCard />

        {/* ============================================================ */}
        {/* SEC 54EC CAPITAL GAIN BONDS (Feature 226)                    */}
        {/* ============================================================ */}
        <Section54ecSentinelCard />

        {/* ============================================================ */}
        {/* SEC 194-IB MONTHLY RENT 2% TDS (Feature 227)                 */}
        {/* ============================================================ */}
        <Section194ibRentTdsCard />

        {/* ============================================================ */}
        {/* SEC 80TTB ₹50K VS 80TTA MATRIX (Feature 228)                 */}
        {/* ============================================================ */}
        <SeniorSection80ttbCard />

        {/* ============================================================ */}
        {/* SGB JOINT HOLDING QUOTA SHIELD (Feature 229)                 */}
        {/* ============================================================ */}
        <SgbJointHoldingTaxCard />

        {/* ============================================================ */}
        {/* SEC 194-IC JDA 10% TDS SENTINEL (Feature 230)                */}
        {/* ============================================================ */}
        <Section194icJdaCard />

        {/* ============================================================ */}
        {/* EPF RULE 9D TAXABLE INTEREST SPLIT (Feature 231)             */}
        {/* ============================================================ */}
        <EpfRule9dTaxSplitCard />

        {/* ============================================================ */}
        {/* POMIS TO RD AUTO-SIP COMPOUNDING (Feature 232)               */}
        {/* ============================================================ */}
        <PomisToRdCompoundingCard />

        {/* ============================================================ */}
        {/* SEC 80EEB EV LOAN INTEREST SHIELD (Feature 233)              */}
        {/* ============================================================ */}
        <Section80eebEvLoanCard />

        {/* ============================================================ */}
        {/* SEC 194Q GOODS PURCHASE 0.1% TDS (Feature 234)               */}
        {/* ============================================================ */}
        <Section194qGoodsPurchaseCard />

        {/* ============================================================ */}
        {/* SEC 80EEA AFFORDABLE HOUSING STACK (Feature 235)             */}
        {/* ============================================================ */}
        <Section80eeaHousingCard />

        {/* ============================================================ */}
        {/* SGB 8Y MATURITY & EARLY EXIT YIELD (Feature 236)             */}
        {/* ============================================================ */}
        <SgbExtendedMaturityCard />

        {/* ============================================================ */}
        {/* SEC 194M PERSONAL CONTRACTOR 5% TDS (Feature 237)            */}
        {/* ============================================================ */}
        <Section194mPersonalPaymentCard />

        {/* ============================================================ */}
        {/* SCSS 3-YEAR BLOCK EXTENSION (Feature 238)                    */}
        {/* ============================================================ */}
        <ScssThreeYearExtensionCard />

        {/* ============================================================ */}
        {/* SEC 80D PREVENTIVE HEALTH CHECKUP (Feature 239)              */}
        {/* ============================================================ */}
        <Section80dPreventiveCheckupCard />

        {/* ============================================================ */}
        {/* SGB VS PHYSICAL GOLD TAX ARBITRAGE (Feature 240)             */}
        {/* ============================================================ */}
        <SgbVsPhysicalGoldArbitrageCard />

        {/* ============================================================ */}
        {/* SEC 194N CASH WITHDRAWAL TDS RADAR (Feature 241)             */}
        {/* ============================================================ */}
        <Section194nCashWithdrawalCard />

        {/* ============================================================ */}
        {/* SSY DEFAULT ACCOUNT REVIVAL (Feature 242)                    */}
        {/* ============================================================ */}
        <SsyDefaultRevivalCard />

        {/* ============================================================ */}
        {/* SEC 80CCD(1B) ₹50K NPS STACK (Feature 243)                   */}
        {/* ============================================================ */}
        <Section80ccd1bNpsStackCard />

        {/* ============================================================ */}
        {/* PPF 15Y MATURITY EXTENSION RULES (Feature 244)               */}
        {/* ============================================================ */}
        <PpfMaturityExtensionCard />

        {/* ============================================================ */}
        {/* SEC 194-IA RURAL AGRI LAND EXEMPTION (Feature 245)           */}
        {/* ============================================================ */}
        <Section194iaRuralLandCard />

        {/* ============================================================ */}
        {/* SSY MULTI-GIRL CHILD 80C STACK (Feature 246)                 */}
        {/* ============================================================ */}
        <SsyMultiGirlChildCard />

        {/* ============================================================ */}
        {/* SGB ITR SCHEDULE DISCLOSURE SENTINEL (Feature 247)           */}
        {/* ============================================================ */}
        <SgbItrScheduleDisclosureCard />

        {/* ============================================================ */}
        {/* SCSS SEC 194A ₹50,000 TDS FLOOR (Feature 248)                */}
        {/* ============================================================ */}
        <ScssSection194aTdsFloorCard />

        {/* ============================================================ */}
        {/* SEC 80D SENIOR CITIZEN MEDICAL EXPENSE (Feature 249)         */}
        {/* ============================================================ */}
        <Section80dSeniorMedicalExpenseCard />

        {/* ============================================================ */}
        {/* SEC 194-IA 30-DAY FORM 26QB LATE FEE (Feature 250)           */}
        {/* ============================================================ */}
        <Section194iaForm26qbLateFeeCard />

        {/* ============================================================ */}
        {/* SGB GIFT TO NON-RELATIVE TAX TRIGGER (Feature 251)           */}
        {/* ============================================================ */}
        <SgbGiftToNonRelativeCard />

        {/* ============================================================ */}
        {/* POMIS UNCLAIMED INTEREST RULE 5(2) (Feature 252)             */}
        {/* ============================================================ */}
        <PomisUnclaimedInterestCard />

        {/* ============================================================ */}
        {/* CORPORATE NPS 14% SEC 80CCD(2) SHIELD (Feature 253)          */}
        {/* ============================================================ */}
        <CorporateNpsSection80ccd2Card />

        {/* ============================================================ */}
        {/* SEC 194-O E-COMMERCE 0.1% TDS SENTINEL (Feature 254)         */}
        {/* ============================================================ */}
        <Section194oEcommerceCard />

        {/* ============================================================ */}
        {/* PPF LOAN FACILITY & INTEREST ENGINE (Feature 255)            */}
        {/* ============================================================ */}
        <PpfLoanFacilityCard />

        {/* ============================================================ */}
        {/* SCSS DEMISE & SPOUSE SUCCESSION (Feature 256)                */}
        {/* ============================================================ */}
        <ScssDeceasedClaimCard />

        {/* ============================================================ */}
        {/* SEC 194R BUSINESS PERK 10% TDS (Feature 257)                 */}
        {/* ============================================================ */}
        <Section194rPerquisiteTdsCard />

        {/* ============================================================ */}
        {/* SSY HIGHER EDUCATION 50% RULE (Feature 258)                  */}
        {/* ============================================================ */}
        <SsyHigherEducationWithdrawalCard />

        {/* ============================================================ */}
        {/* SEC 194S CRYPTO 1% TDS SENTINEL (Feature 259)                */}
        {/* ============================================================ */}
        <Section194sCryptoTdsCard />

        {/* ============================================================ */}
        {/* SGB DEMAT CONVERSION GATEWAY (Feature 260)                   */}
        {/* ============================================================ */}
        <SgbDematConversionCard />

        {/* ============================================================ */}
        {/* SEC 80GG NON-HRA RENT DEDUCTION (Feature 261)                */}
        {/* ============================================================ */}
        <Section80ggRentDeductionCard />

        {/* ============================================================ */}
        {/* POTD TIME DEPOSIT 80C & PENALTY ENGINE (Feature 262)         */}
        {/* ============================================================ */}
        <PotdTimeDepositCard />

        {/* ============================================================ */}
        {/* SEC 206AB/CCA NON-FILER TDS SENTINEL (Feature 263)           */}
        {/* ============================================================ */}
        <Section206abPenalTdsCard />

        {/* ============================================================ */}
        {/* MAHILA SAMMAN (MSSC) 7.5% YIELD (Feature 264)                */}
        {/* ============================================================ */}
        <MsscMahilaSammanCard />

        {/* ============================================================ */}
        {/* LAND ACQUISITION TDS SENTINEL (Feature 265)                  */}
        {/* ============================================================ */}
        <Section194laCompulsoryAcquisitionCard />

        {/* ============================================================ */}
        {/* SEC 54F CAPITAL GAIN EXEMPTION (Feature 266)                 */}
        {/* ============================================================ */}
        <Section54fExemptionCard />

        {/* ============================================================ */}
        {/* FMV 2001 BASE RESET & SDV CAP (Feature 267)                  */}
        {/* ============================================================ */}
        <Fmv2001StampDutyCapCard />

        {/* ============================================================ */}
        {/* SCSS VS NSC SOVEREIGN COMPARISON (Feature 268)               */}
        {/* ============================================================ */}
        <ScssVsNscComparisonCard />

        {/* ============================================================ */}
        {/* SEC 80D MULTI-GEN HEALTH STACK (Feature 269)                 */}
        {/* ============================================================ */}
        <Section80dMultiGenStackCard />

        {/* ============================================================ */}
        {/* SEC 194A BANK FD TDS SENTINEL (Feature 270)                  */}
        {/* ============================================================ */}
        <Section194aBankFdThresholdCard />

        {/* ============================================================ */}
        {/* SGB SECONDARY CAPITAL LOSS SET-OFF (Feature 271)             */}
        {/* ============================================================ */}
        <SgbCapitalLossSetoffCard />

        {/* ============================================================ */}
        {/* SSY NRI STATUS CHANGE & DEEMED CLOSURE (Feature 272)         */}
        {/* ============================================================ */}
        <SsyNriBanClosureCard />

        {/* ============================================================ */}
        {/* SEC 80GGA SCIENTIFIC RESEARCH 100% (Feature 273)             */}
        {/* ============================================================ */}
        <Section80ggaResearchDonationCard />

        {/* ============================================================ */}
        {/* SEC 194E FOREIGN SPORTSMAN 20% TDS (Feature 274)             */}
        {/* ============================================================ */}
        <Section194eSportsmanTdsCard />

        {/* ============================================================ */}
        {/* PPF POST OFFICE / BANK TRANSFER (Feature 275)                */}
        {/* ============================================================ */}
        <PpfAccountTransferCard />

        {/* ============================================================ */}
        {/* SEC 54EC CAPITAL GAIN BONDS ₹50L (Feature 276)               */}
        {/* ============================================================ */}
        <Section54ecBondExemptionCard />

        {/* ============================================================ */}
        {/* SEC 194-IA MULTI-PARTY AGGREGATOR (Feature 277)              */}
        {/* ============================================================ */}
        <Section194iaMultiPartyCard />

        {/* ============================================================ */}
        {/* SGB 2.5% COUPON & SEC 193 EXEMPTION (Feature 278)            */}
        {/* ============================================================ */}
        <SgbCouponTdsExemptionCard />

        {/* ============================================================ */}
        {/* SCSS SPOUSE ₹60L HOUSEHOLD MATRIX (Feature 279)              */}
        {/* ============================================================ */}
        <ScssSpouseJointCeilingCard />

        {/* ============================================================ */}
        {/* SEC 80EE FIRST-TIME HOME LOAN ₹50K (Feature 280)             */}
        {/* ============================================================ */}
        <Section80eeFirstHomeLoanCard />

        {/* ============================================================ */}
        {/* SEC 194N NON-FILER CASH TDS (Feature 281)                    */}
        {/* ============================================================ */}
        <Section194nNonFilerCashCard />

        {/* ============================================================ */}
        {/* PORD ADVANCE REBATE & LOAN (Feature 282)                     */}
        {/* ============================================================ */}
        <PordAdvanceRebateLoanCard />

        {/* ============================================================ */}
        {/* SSY 15-YR DEPOSIT VS 21-YR MATURITY (Feature 283)            */}
        {/* ============================================================ */}
        <Ssy15YrDeposit21YrMaturityCard />

        {/* ============================================================ */}
        {/* SEC 194DA LIFE INSURANCE 5% NET TDS (Feature 284)            */}
        {/* ============================================================ */}
        <Section194daNetIncomeTdsCard />

        {/* ============================================================ */}
        {/* PPF DECEASED ACCOUNT SETTLEMENT (Feature 285)                */}
        {/* ============================================================ */}
        <PpfDeceasedClaimCard />

        {/* ============================================================ */}
        {/* SEC 80C VS 80CCD(1B) NPS OPTIMIZER (Feature 286)             */}
        {/* ============================================================ */}
        <Nps80ccd1bOptimizerCard />

        {/* ============================================================ */}
        {/* SEC 194C TRANSPORTER TDS & FORM 15J (Feature 287)            */}
        {/* ============================================================ */}
        <Section194cTransporterCard />

        {/* ============================================================ */}
        {/* POMIS JOINT ₹15L & 5-YR MATURITY (Feature 288)               */}
        {/* ============================================================ */}
        <PomisMonthlyIncomeCard />

        {/* ============================================================ */}
        {/* SEC 54B AGRI-LAND REINVESTMENT (Feature 289)                 */}
        {/* ============================================================ */}
        <Section54bAgriculturalCard />

        {/* ============================================================ */}
        {/* SEC 194J PROFESSIONAL VS TECHNICAL DUAL TDS (Feature 290)   */}
        {/* ============================================================ */}
        <Section194jDualRateCard />

        {/* ============================================================ */}
        {/* KVP 115-MONTH DOUBLING & RULE 7 EXIT (Feature 291)           */}
        {/* ============================================================ */}
        <KvpDoublingTenureCard />

        {/* ============================================================ */}
        {/* SEC 80U / 80DD DISABILITY DEDUCTION & 10-IA (Feature 292)    */}
        {/* ============================================================ */}
        <Section80u80ddDisabilityCard />

        {/* ============================================================ */}
        {/* SGB SECONDARY DISCOUNT & SEC 47(viic) (Feature 293)          */}
        {/* ============================================================ */}
        <SgbSecondaryDiscountCard />

        {/* ============================================================ */}
        {/* SEC 194H COMMISSION 2% TDS & ₹15K THRESHOLD (Feature 294)   */}
        {/* ============================================================ */}
        <Section194hCommissionTdsCard />

        {/* ============================================================ */}
        {/* ATAL PENSION YOJANA (APY) GUARANTEED TIERS (Feature 295)     */}
        {/* ============================================================ */}
        <ApyPensionTiersCard />

        {/* ============================================================ */}
        {/* SEC 80EEA AFFORDABLE HOUSING LOAN INTEREST (Feature 296)     */}
        {/* ============================================================ */}
        <Section80eeaAffordableHousingCard />

        {/* ============================================================ */}
        {/* SEC 194M INDIVIDUAL/HUF CONTRACTOR TDS (Feature 297)         */}
        {/* ============================================================ */}
        <Section194mIndividualTdsCard />

        {/* ============================================================ */}
        {/* NSC ACCRUED INTEREST DEEMED REINVESTMENT (Feature 298)       */}
        {/* ============================================================ */}
        <NscAccruedInterest80cCard />

        {/* ============================================================ */}
        {/* SEC 54 VS 54EC REINVESTMENT COMPARISON (Feature 299)         */}
        {/* ============================================================ */}
        <Section54vs54ecComparisonCard />

        {/* ============================================================ */}
        {/* SEC 194-IA PROPERTY TDS HIGHER OF SDV (Feature 300)          */}
        {/* ============================================================ */}
        <Section194iaSdvComparisonCard />

        {/* ============================================================ */}
        {/* SCSS FORM 15H TDS WAIVER ENGINE (Feature 301)                */}
        {/* ============================================================ */}
        <ScssForm15hEligibilityCard />

        {/* ============================================================ */}
        {/* SGB PREMATURE RBI BUYBACK WINDOW (Feature 302)               */}
        {/* ============================================================ */}
        <SgbRbiPrematureRedemptionCard />

        {/* ============================================================ */}
        {/* SEC 80EEB ELECTRIC VEHICLE LOAN INTEREST (Feature 303)       */}
        {/* ============================================================ */}
        <Section80eebEvLoanInterestCard />

        {/* ============================================================ */}
        {/* POST OFFICE RD DEFAULT FEE & REVIVAL (Feature 304)           */}
        {/* ============================================================ */}
        <PordDefaultFeeCard />

        {/* ============================================================ */}
        {/* SEC 194Q VS 206C(1H) HIERARCHY SENTINEL (Feature 305)        */}
        {/* ============================================================ */}
        <Section194qVs206c1hCard />
        {/* ============================================================ */}
        <View style={s.autoPlanCard}>
          <Text style={s.autoPlanTitle}>Auto-Plan Builder</Text>
          <Text style={s.autoPlanSub}>Adjust your monthly flow. AI suggests 50/30/20.</Text>

          {/* Center Donut Allocation Summary */}
          <View style={s.donutCenterBox}>
            <View style={s.donutRingGraphic}>
              <View style={s.donutInnerCutout}>
                <Text style={s.donutTotalLabel}>TOTAL</Text>
                <Text style={s.donutTotalValue}>
                  {formatCurrency(metrics.income || 50000, hideBalances)}
                </Text>
              </View>
            </View>
          </View>

          {/* 5 Allocation Sliders */}
          <View style={s.slidersContainer}>
            {/* Rent & Bills */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Rent & Bills</Text>
                <Text style={s.sliderValue}>40% ({formatCurrency((metrics.income || 50000) * 0.4, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "40%", backgroundColor: "#10B981" }]} />
                <View style={[s.sliderThumb, { left: "40%" }]} />
              </View>
            </View>

            {/* Groceries */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Groceries</Text>
                <Text style={s.sliderValue}>20% ({formatCurrency((metrics.income || 50000) * 0.2, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "20%", backgroundColor: "#F59E0B" }]} />
                <View style={[s.sliderThumb, { left: "20%" }]} />
              </View>
            </View>

            {/* Leisure */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Leisure</Text>
                <Text style={s.sliderValue}>15% ({formatCurrency((metrics.income || 50000) * 0.15, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "15%", backgroundColor: "#38BDF8" }]} />
                <View style={[s.sliderThumb, { left: "15%" }]} />
              </View>
            </View>

            {/* Savings */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Savings</Text>
                <Text style={s.sliderValue}>15% ({formatCurrency((metrics.income || 50000) * 0.15, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "15%", backgroundColor: "#A855F7" }]} />
                <View style={[s.sliderThumb, { left: "15%" }]} />
              </View>
            </View>

            {/* Investments */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Investments</Text>
                <Text style={s.sliderValue}>10% ({formatCurrency((metrics.income || 50000) * 0.1, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "10%", backgroundColor: "#EC4899" }]} />
                <View style={[s.sliderThumb, { left: "10%" }]} />
              </View>
            </View>
          </View>

          <View style={s.autoPlanFooter}>
            <View>
              <Text style={s.autoPlanAllocationLabel}>Total Allocation</Text>
              <Text style={s.autoPlanAllocationValue}>100%</Text>
            </View>

            <Pressable
              style={s.recalculateBtn}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                Alert.alert("Auto-Plan Balanced", "AI has recalculated your optimal 50/30/20 allocation for this month.");
              }}
            >
              <Ionicons name="refresh" size={14} color="#052e16" />
              <Text style={s.recalculateBtnText}>Recalculate</Text>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1: GAMIFICATION, STREAKS & DAILY HABITS          */}
        {/* ============================================================ */}
        <View style={s.gamificationCard}>
          <View style={s.gamificationHeaderRow}>
            <View style={s.saverLevelBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#FBBF24" />
              <Text style={s.saverLevelText}>Alex Doe · Level 5 Saver</Text>
            </View>
          </View>

          {/* Stats: Streak & Discipline */}
          <View style={s.streakStatsRow}>
            <View style={s.streakBox}>
              <Ionicons name="flame" size={20} color="#F97316" />
              <Text style={s.streakNumber}>12</Text>
              <Text style={s.streakLabel}>Day Streak</Text>
            </View>

            <View style={s.streakBox}>
              <Ionicons name="shield" size={20} color="#38BDF8" />
              <Text style={s.streakNumber}>85</Text>
              <Text style={s.streakLabel}>Discipline</Text>
            </View>
          </View>

          {/* Badges Shelf */}
          <Text style={s.badgesTitle}>Badges</Text>
          <View style={s.badgesRow}>
            <View style={s.badgeCard}>
              <Ionicons name="ribbon" size={24} color="#FBBF24" />
              <Text style={s.badgeName}>Smart Saver</Text>
            </View>

            <View style={s.badgeCard}>
              <Ionicons name="star" size={24} color="#34D399" />
              <Text style={s.badgeName}>No Shopping</Text>
            </View>

            <View style={s.badgeCard}>
              <Ionicons name="trophy" size={24} color="#94A3B8" />
              <Text style={s.badgeName}>Goal Crusher</Text>
            </View>
          </View>

          {/* Daily Habits Checklist */}
          <Text style={s.habitsTitle}>Daily Habits</Text>
          <View style={s.habitsContainer}>
            <Pressable
              style={s.habitRow}
              onPress={() => {
                const nextVal = !dailyHabits.checkBalance;
                setDailyHabits((h) => ({ ...h, checkBalance: nextVal }));
                if (nextVal) {
                  setCelebrationConfig({
                    visible: true,
                    title: "Habit Checked: Check Balance! 🌅",
                    subtitle: "Starting your morning with financial awareness keeps leaks at zero.",
                    rewardText: "+25 Saver XP • Streak Protected",
                  });
                }
              }}
            >
              <View style={s.habitIconCircle}>
                <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.habitTitle}>Check Balance</Text>
                <Text style={s.habitSub}>Every morning</Text>
              </View>
              <View style={[s.habitCheckbox, dailyHabits.checkBalance && s.habitChecked]}>
                {dailyHabits.checkBalance && <Ionicons name="checkmark" size={13} color="#052e16" />}
              </View>
            </Pressable>

            <Pressable
              style={s.habitRow}
              onPress={() => {
                const nextVal = !dailyHabits.noZeroSpend;
                setDailyHabits((h) => ({ ...h, noZeroSpend: nextVal }));
                if (nextVal) {
                  setCelebrationConfig({
                    visible: true,
                    title: "No-Spend Day Unlocked! 🛡️",
                    subtitle: "Zero unbudgeted spending today! Your savings velocity is soaring.",
                    rewardText: "+50 Saver XP • Level 5 Saver Boost",
                  });
                }
              }}
            >
              <View style={s.habitIconCircle}>
                <Ionicons name="stopwatch-outline" size={18} color="#38BDF8" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.habitTitle}>No $0 Days</Text>
                <Text style={s.habitSub}>Spend nothing today</Text>
              </View>
              <View style={[s.habitCheckbox, dailyHabits.noZeroSpend && s.habitChecked]}>
                {dailyHabits.noZeroSpend && <Ionicons name="checkmark" size={13} color="#052e16" />}
              </View>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1 & 6: UPCOMING BILLS (NEXT 7 DAYS)              */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={s.sectionTitle}>Upcoming Bills</Text>
              <View style={s.next7DaysBadge}>
                <Text style={s.next7DaysText}>Next 7 days</Text>
              </View>
            </View>
          </View>
          <Pressable onPress={() => router.push("/upcoming-payments" as any)}>
            <Text style={s.sectionLink}>View All</Text>
          </Pressable>
        </View>

        <View style={s.upcomingContainer}>
          {/* Netflix (Tomorrow) $15.99 */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(229, 9, 20, 0.15)" }]}>
              <Text style={s.billLogoLetter}>N</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Netflix</Text>
              <Text style={s.billItemSub}>Tomorrow</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "$15.99"}
            </Text>
          </View>

          {/* Electricity $84.99 */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
              <Ionicons name="flash" size={16} color="#38BDF8" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Electricity</Text>
              <Text style={s.billItemSub}>Due in 3 days</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "$84.99"}
            </Text>
          </View>

          {/* Loan EMI Payment ₹14.24K */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(244, 63, 94, 0.15)" }]}>
              <Ionicons name="alert-circle" size={16} color="#F43F5E" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Loan EMI Payment</Text>
              <Text style={s.billItemSub}>Due in 8 hr(s) · Axis Bank Ltd</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "₹14.24K"}
            </Text>
          </View>
        </View>

        {/* ============================================================ */}
        {/* FINANCIAL ASSETS BREAKDOWN PORTFOLIO                         */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionTitle}>Financial Portfolio</Text>
            <Text style={s.sectionSub}>All connected asset classes</Text>
          </View>
        </View>

        <View style={s.assetStack}>
          {/* Liquid Cash */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/(tabs)/accounts")}
            accessibilityRole="button"
            accessibilityLabel="Liquid Accounts"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(56, 189, 248, 0.12)" }]}>
              <Ionicons name="wallet-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Liquid Accounts</Text>
              <Text style={s.assetSub} numberOfLines={1}>
                {accounts.filter((a) => a.type !== "credit_card").length} linked bank accounts
              </Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.cash, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Investments / Demat */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/(tabs)/assets")}
            accessibilityRole="button"
            accessibilityLabel="Demat & Mutual Funds"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(16, 185, 129, 0.12)" }]}>
              <Ionicons name="trending-up-outline" size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Demat & Mutual Funds</Text>
              <Text style={s.assetSub} numberOfLines={1}>{holdings.length} stocks & direct folios</Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.investmentValue, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Savings Vault & Sweep */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/savings" as any)}
            accessibilityRole="button"
            accessibilityLabel="Savings Vault"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(16, 185, 129, 0.12)" }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Savings & Surplus Vault</Text>
              <Text style={s.assetSub} numberOfLines={1}>Month-end automated rollover</Text>
            </View>
            <Text style={[s.assetValue, { color: colors.green }]} numberOfLines={1}>
              {formatCurrency(metrics.savingsPool, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Fixed Deposits */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/fixed-deposits" as any)}
            accessibilityRole="button"
            accessibilityLabel="Fixed Deposits"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(245, 158, 11, 0.12)" }]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Fixed Deposits (FDs)</Text>
              <Text style={s.assetSub} numberOfLines={1}>Term deposit guarantees</Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.fdValue, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Credit & Liabilities */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/liabilities" as any)}
            accessibilityRole="button"
            accessibilityLabel="Credit & Loans"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(244, 63, 94, 0.12)" }]}>
              <Ionicons name="card-outline" size={20} color={colors.rose} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Credit & Loans</Text>
              <Text style={s.assetSub} numberOfLines={1}>Outstanding balance & EMIs</Text>
            </View>
            <Text style={[s.assetValue, { color: colors.rose }]} numberOfLines={1}>
              -{formatCurrency(metrics.liabilitiesTotal, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>
        </View>

        {/* ============================================================ */}
        {/* LIVE SMS TRACKING & AUTO-SYNC ENGINE                         */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={s.sectionTitle}>SMS Live Tracking</Text>
              <View style={s.smsLiveBadge}>
                <View style={s.pulseGreenDot} />
                <Text style={s.smsLiveBadgeText}>ACTIVE</Text>
              </View>
            </View>
            <Text style={s.sectionSub}>100% Real-time Indian Bank & UPI Ingestion</Text>
          </View>
        </View>

        <View style={s.fintechContainer}>
          <View style={s.fintechRow}>
            {/* Clipboard Scanner */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={handleScanClipboard}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                <Ionicons name="clipboard" size={22} color={colors.green} />
              </View>
              <Text style={s.fintechCardTitle}>Scan Clipboard</Text>
              <Text style={s.fintechCardDesc}>Auto-detect copied SMS</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(16, 185, 129, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.green }]}>Check Now</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.green} />
              </View>
            </Pressable>

            {/* Batch Paste & Sync */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => setShowSmsModal(true)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(245, 158, 11, 0.15)" }]}>
                <Ionicons name="chatbubbles" size={22} color={colors.gold} />
              </View>
              <Text style={s.fintechCardTitle}>Paste & Bulk Sync</Text>
              <Text style={s.fintechCardDesc}>Sync multiple alerts</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(245, 158, 11, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.gold }]}>Sync SMS</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.gold} />
              </View>
            </Pressable>
          </View>

          {/* Quick Bank Presets Bar */}
          <View style={s.smsPresetCard}>
            <View style={s.smsPresetHeader}>
              <Ionicons name="sparkles" size={15} color={colors.primary} />
              <Text style={s.smsPresetTitle}>Quick-Test Bank SMS Alerts (1-Tap Sync)</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {SAMPLE_INDIAN_SMS_PRESETS.map((preset, idx) => (
                <Pressable
                  key={idx}
                  style={s.smsPresetPill}
                  onPress={async () => {
                    const parsed = parseFinancialSMS(preset.text, preset.sender);
                    if (parsed) {
                      const res = await importParsedSMSAlert(parsed);
                      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      if (res.isDuplicate) {
                        Alert.alert("Already Synced", `${preset.bank} alert (${formatINR(preset.expectedAmount)}) is already in your ledger.`);
                      } else {
                        Alert.alert("Transaction Ingested!", `Successfully recorded ${parsed.merchant} (${preset.type === "income" ? "+" : "-"}${formatINR(preset.expectedAmount)}) into your account.`);
                        await refresh();
                      }
                    }
                  }}
                >
                  <Text style={s.smsPresetBank}>{preset.bank}</Text>
                  <Text style={[s.smsPresetAmount, { color: preset.type === "income" ? colors.green : colors.rose }]}>
                    {preset.type === "income" ? "+" : "-"}{formatINR(preset.expectedAmount)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

      {/* Celebration Particle Engine Modal (Feature 4 of 101) */}
      <CelebrationParticleEngine
        visible={celebrationConfig.visible}
        title={celebrationConfig.title}
        subtitle={celebrationConfig.subtitle}
        rewardText={celebrationConfig.rewardText}
        onDismiss={() => setCelebrationConfig((prev) => ({ ...prev, visible: false }))}
      />
          </View>
        </View>

        {/* ============================================================ */}
        {/* RECENT ACTIVITY                                              */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Recent Activity</Text>
          <Pressable onPress={() => router.push("/transactions" as any)}>
            <Text style={s.sectionLink}>View All ({transactions.length})</Text>
          </Pressable>
        </View>

        <View style={s.activityStack}>
          {recent.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="receipt-outline" size={32} color={colors.muted} />
              <Text style={s.emptyText}>No activity recorded yet</Text>
              <Text style={s.emptySub}>Add an expense or sync transactions via Bank SMS</Text>
            </View>
          ) : (
            recent.map((tx) => {
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";
              const iconName = getMerchantIcon(tx.merchant, tx.category);

              return (
                <View key={tx.id} style={s.txItem}>
                  <View
                    style={[
                      s.txIconBox,
                      {
                        backgroundColor: isIncome
                          ? "rgba(16, 185, 129, 0.12)"
                          : isTransfer
                          ? "rgba(56, 189, 248, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                      },
                    ]}
                  >
                    <Ionicons
                      name={iconName as any}
                      size={20}
                      color={
                        isIncome
                          ? colors.green
                          : isTransfer
                          ? colors.primary
                          : colors.text
                      }
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.txMerchant} numberOfLines={1}>
                      {tx.merchant || tx.category || "Transaction"}
                    </Text>
                    <View style={s.txMetaRow}>
                      <Text style={s.txCategory}>{tx.category}</Text>
                      <Text style={s.txDot}>•</Text>
                      <Text style={s.txMethod}>{formatDateIndian(tx.date)}</Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      s.txAmount,
                      {
                        color: isIncome
                          ? colors.green
                          : isTransfer
                          ? colors.primary
                          : colors.text,
                      },
                    ]}
                  >
                    {isIncome ? "+" : isTransfer ? "⇄ " : "-"}
                    {formatCurrency(tx.amount, hideBalances)}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
      </MagneticPullRefresh>

      {/* ============================================================ */}
      {/* FLOATING UNDO AND RECOVERY TOAST                             */}
      {/* ============================================================ */}
      {undoToast && (
        <View style={s.undoToastWrap}>
          <View style={s.undoToast}>
            <Ionicons name="checkmark-circle" size={18} color={colors.green} />
            <Text style={s.undoToastMessage} numberOfLines={1}>
              {undoToast.message}
            </Text>
            <Pressable
              style={s.undoActionBtn}
              onPress={handleUndo}
              accessibilityRole="button"
              accessibilityLabel="Undo action"
            >
              <Text style={s.undoActionText}>UNDO</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* FAST ADD TRANSACTION MODAL                                   */}
      {/* ============================================================ */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAddModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Quick Transaction</Text>
              <Pressable
                onPress={() => setShowAddModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {/* Type Selector (Expense vs Income) */}
            <View style={s.segmentedRow}>
              <Pressable
                style={[s.segmentBtn, txType === "expense" && s.segmentBtnActive]}
                onPress={() => {
                  setTxType("expense");
                  setTxCategory("Food & Dining");
                }}
              >
                <Text
                  style={[
                    s.segmentBtnText,
                    txType === "expense" && s.segmentBtnTextActive,
                  ]}
                >
                  Expense
                </Text>
              </Pressable>
              <Pressable
                style={[s.segmentBtn, txType === "income" && s.segmentBtnActiveGreen]}
                onPress={() => {
                  setTxType("income");
                  setTxCategory("Salary");
                }}
              >
                <Text
                  style={[
                    s.segmentBtnText,
                    txType === "income" && s.segmentBtnTextActive,
                  ]}
                >
                  Income
                </Text>
              </Pressable>
            </View>

            {/* Big Amount Input */}
            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <View style={s.amountInputRow}>
              <Text style={s.amountCurrencySymbol}>₹</Text>
              <TextInput
                style={s.amountInput}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.muted}
                value={txAmount}
                onChangeText={setTxAmount}
                autoFocus
              />
            </View>

            {/* Quick Increment Chips */}
            <View style={s.quickChipsRow}>
              {[100, 500, 1000, 2000, 5000].map((val) => (
                <Pressable
                  key={val}
                  style={s.quickChip}
                  onPress={() => {
                    const current = parseFloat(txAmount) || 0;
                    setTxAmount(String(current + val));
                  }}
                >
                  <Text style={s.quickChipText}>+₹{val}</Text>
                </Pressable>
              ))}
            </View>

            {/* Category Selector Chips */}
            <Text style={[s.inputLabel, { marginTop: 14 }]}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {(txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((cat) => {
                const isSelected = txCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[s.catChip, isSelected && s.catChipSelected]}
                    onPress={() => setTxCategory(cat)}
                  >
                    <Text
                      style={[
                        s.catChipText,
                        isSelected && { color: "#000", fontWeight: "900" },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Account Selector */}
            <Text style={s.inputLabel}>ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {accounts.map((acc) => {
                const isSelected = txAccountId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    style={[s.accountChip, isSelected && s.accountChipSelected]}
                    onPress={() => setTxAccountId(acc.id)}
                  >
                    <Ionicons
                      name="wallet-outline"
                      size={14}
                      color={isSelected ? colors.primary : colors.secondary}
                    />
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Merchant / Note (Optional) */}
            <Text style={s.inputLabel}>MERCHANT / NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.inputBox}
              placeholder="e.g. Swiggy, Netflix, Amazon"
              placeholderTextColor={colors.muted}
              value={txMerchant}
              onChangeText={setTxMerchant}
            />

            {/* Save Button */}
            <Pressable style={s.primaryModalBtn} onPress={handleSaveTransaction}>
              <Text style={s.primaryModalBtnText}>
                Save {txType === "expense" ? "Expense" : "Income"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* FAST TRANSFER MODAL (NEUTRAL BETWEEN ACCOUNTS)               */}
      {/* ============================================================ */}
      <Modal
        visible={showTransferModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTransferModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowTransferModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Transfer Between Accounts</Text>
                <Text style={s.modalSub}>Move funds without inflating income or expenses</Text>
              </View>
              <Pressable
                onPress={() => setShowTransferModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {/* Explanatory Banner */}
            <View style={s.neutralTransferBanner}>
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={s.neutralTransferBannerText}>
                Transfers are neutral: source decreases and destination increases with zero effect on budget limits.
              </Text>
            </View>

            {/* From Account */}
            <Text style={s.inputLabel}>FROM ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {accounts.map((acc) => {
                const isSelected = transferFromId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    style={[s.accountChip, isSelected && s.accountChipSelected]}
                    onPress={() => setTransferFromId(acc.id)}
                  >
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* To Account */}
            <Text style={s.inputLabel}>TO ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {accounts.map((acc) => {
                const isSelected = transferToId === acc.id;
                const isSame = transferFromId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    disabled={isSame}
                    style={[
                      s.accountChip,
                      isSelected && s.accountChipSelected,
                      isSame && { opacity: 0.35 },
                    ]}
                    onPress={() => setTransferToId(acc.id)}
                  >
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Amount */}
            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.inputBox}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              placeholderTextColor={colors.muted}
              value={transferAmount}
              onChangeText={setTransferAmount}
            />

            {/* Note */}
            <Text style={s.inputLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.inputBox}
              placeholder="e.g. Sweep to emergency savings"
              placeholderTextColor={colors.muted}
              value={transferNote}
              onChangeText={setTransferNote}
            />

            <Pressable style={s.primaryModalBtn} onPress={handleSaveTransfer}>
              <Text style={s.primaryModalBtnText}>Complete Transfer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* INTRODUCING REMINDERS MODAL (Image 6 reference)              */}
      {/* ============================================================ */}
      <Modal
        visible={showRemindersModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemindersModal(false)}
      >
        <View style={s.modalOverlayCenter}>
          <View style={s.reminderModalCard}>
            <Pressable
              style={s.modalCloseBtnCorner}
              onPress={() => setShowRemindersModal(false)}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            <View style={s.modalGraphicBox}>
              <View style={s.modalClockCircle}>
                <Ionicons name="alarm" size={54} color="#38BDF8" />
              </View>
            </View>

            <Text style={s.modalHeading}>Introducing Reminders</Text>

            <Text style={s.modalSubheading}>
              Get notified about upcoming payouts with Reminders
            </Text>

            <Text style={s.modalBody}>
              This helps you in automatically keeping track of upcoming SIP Payments, Loan EMI bills, Credit Card Payouts and much more.
            </Text>

            <Pressable
              style={s.modalContinueBtn}
              onPress={() => setShowRemindersModal(false)}
            >
              <Text style={s.modalContinueBtnText}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* SMS AUTO-TRACKER & BATCH INGESTION MODAL                     */}
      {/* ============================================================ */}
      <Modal
        visible={showSmsModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSmsModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowSmsModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>SMS Live Ingestion Engine</Text>
                <Text style={s.modalSub}>Single or Multi-SMS batch auto-sync</Text>
              </View>
              <Pressable
                onPress={() => setShowSmsModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 440 }}>
              {/* Quick Actions Row */}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                <Pressable
                  style={[s.quickFillBtn, { flex: 1 }]}
                  onPress={async () => {
                    const clip = await checkClipboardForFinancialSMS();
                    if (clip) {
                      setSmsInput(clip.rawText);
                      handleParseSMS(clip.rawText);
                    } else {
                      Alert.alert("Clipboard Scan", "No unrecorded bank SMS in clipboard.");
                    }
                  }}
                >
                  <Ionicons name="clipboard-outline" size={14} color={colors.primary} />
                  <Text style={s.quickFillText}>Paste Clipboard</Text>
                </Pressable>

                <Pressable
                  style={[s.quickFillBtn, { flex: 1 }]}
                  onPress={() => {
                    const sampleBatch = SAMPLE_INDIAN_SMS_PRESETS.slice(0, 3).map((p) => p.text).join("\n\n");
                    setSmsInput(sampleBatch);
                    handleParseSMS(sampleBatch);
                  }}
                >
                  <Ionicons name="layers-outline" size={14} color={colors.gold} />
                  <Text style={[s.quickFillText, { color: colors.gold }]}>Load Multi-SMS</Text>
                </Pressable>
              </View>

              <Text style={s.inputLabel}>Paste SMS message(s)</Text>
              <TextInput
                style={[s.inputBox, { height: 95, textAlignVertical: "top" }]}
                multiline
                value={smsInput}
                onChangeText={(txt) => {
                  setSmsInput(txt);
                  if (txt.length > 15) handleParseSMS(txt);
                }}
                placeholder="Paste one or multiple SMS alerts:\ne.g. Rs. 650 debited from A/C **4821 to SWIGGY on 21-Oct-26..."
                placeholderTextColor={colors.muted}
              />

              {/* Single SMS Preview */}
              {parsedSms && batchAlerts.length === 0 && (
                <View style={s.previewCard}>
                  <Text style={s.previewBankText}>{parsedSms.bankName || "Bank Transaction"}</Text>
                  <View style={s.smsExtractedRow}>
                    <Text style={s.smsExtractedMerchant}>{parsedSms.merchant}</Text>
                    <Text
                      style={[
                        s.smsExtractedAmount,
                        { color: parsedSms.type === "income" ? colors.green : colors.rose },
                      ]}
                    >
                      {parsedSms.type === "income" ? "+" : "-"}
                      {formatINR(parsedSms.amount)}
                    </Text>
                  </View>
                  <View style={s.smsMetaRow}>
                    <Text style={s.smsTag}>{parsedSms.category}</Text>
                    <Text style={s.smsTag}>{parsedSms.paymentMethod}</Text>
                    {parsedSms.accountTail && <Text style={s.smsTag}>A/c {parsedSms.accountTail}</Text>}
                  </View>

                  <Pressable
                    style={[s.primaryModalBtn, { marginTop: 14 }]}
                    onPress={handleImportSMSAlert}
                  >
                    <Text style={s.primaryModalBtnText}>Save Transaction to Ledger</Text>
                  </Pressable>
                </View>
              )}

              {/* Batch SMS Preview */}
              {batchAlerts.length > 0 && (
                <View style={s.previewCard}>
                  <View style={s.previewHeader}>
                    <Text style={s.previewBankText}>Batch Detection</Text>
                    <Text style={s.previewCountText}>{batchAlerts.length} transactions detected</Text>
                  </View>

                  {batchAlerts.map((item, idx) => (
                    <View key={idx} style={[s.smsExtractedRow, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.smsExtractedMerchant}>{item.merchant}</Text>
                        <Text style={{ fontSize: 10, color: colors.secondary }}>{item.bankName} • {item.category}</Text>
                      </View>
                      <Text
                        style={[
                          s.smsExtractedAmount,
                          { color: item.type === "income" ? colors.green : colors.rose },
                        ]}
                      >
                        {item.type === "income" ? "+" : "-"}
                        {formatINR(item.amount)}
                      </Text>
                    </View>
                  ))}

                  <Pressable
                    style={[s.primaryModalBtn, { marginTop: 14 }, isBatchSyncing && { opacity: 0.6 }]}
                    onPress={handleSyncBatchSMS}
                    disabled={isBatchSyncing}
                  >
                    <Text style={s.primaryModalBtnText}>
                      {isBatchSyncing ? "Syncing Batch..." : `Sync All ${batchAlerts.length} Transactions`}
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <OnboardingModal
        visible={!hasCompletedOnboarding}
        onClose={() => void completeOnboarding()}
      />

      <AppUpdateModal
        visible={showUpdateModal}
        manifest={updateManifest}
        onClose={() => setShowUpdateModal(false)}
      />

      <WellnessRadarModal
        visible={showWellnessRadar}
        onClose={() => setShowWellnessRadar(false)}
        monthlyIncome={metrics.income}
        monthlySavings={metrics.savings}
        totalDebt={metrics.creditDebt}
        liquidCash={metrics.cash}
        monthlyExpenses={metrics.expenses}
        isOverBudget={metrics.isOverBudget}
        investmentTotal={metrics.investmentValue}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    // Screenshot 1 Header & Wellness Score
    screenshotHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    greetingText: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.3,
    },
    wellnessPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      borderColor: "rgba(16, 185, 129, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginTop: 4,
      alignSelf: "flex-start",
    },
    wellnessDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#10B981",
    },
    wellnessText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    avatarContainer: {
      position: "relative",
    },
    avatarCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      borderWidth: 1.5,
      borderColor: "rgba(16, 185, 129, 0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    proTagBadge: {
      position: "absolute",
      bottom: -3,
      right: -3,
      backgroundColor: "#047857",
      paddingHorizontal: 4,
      paddingVertical: 1,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: "#10B981",
    },
    proTagText: {
      fontSize: 7.5,
      fontWeight: "900",
      color: "#ECFDF5",
    },
    totalBalanceSection: {
      marginBottom: 16,
    },
    totalBalanceLabel: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    totalBalanceNumber: {
      fontSize: 32,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.5,
    },

    // Card Carousel
    cardCarouselContainer: {
      paddingRight: 16,
      gap: 14,
      marginBottom: 20,
    },
    luxuryCard: {
      width: 270,
      height: 160,
      borderRadius: 20,
      padding: 16,
      justifyContent: "space-between",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 6,
    },
    cardDutchBangla: {
      backgroundColor: "#062314",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
    },
    cardAxisTitanium: {
      backgroundColor: "#18181B",
      borderWidth: 1,
      borderColor: "rgba(217, 119, 6, 0.35)",
    },
    cardAddDashed: {
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderWidth: 1.5,
      borderColor: "rgba(255, 255, 255, 0.15)",
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "center",
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardBankName: {
      fontSize: 13,
      fontWeight: "800",
      color: "#F1F5F9",
      letterSpacing: 0.3,
    },
    cardChipRow: {
      marginVertical: 2,
    },
    cardBalanceBox: {},
    cardBalanceLabel: {
      fontSize: 9.5,
      color: "rgba(255, 255, 255, 0.6)",
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    cardBalanceValue: {
      fontSize: 19,
      fontWeight: "900",
      color: "#FFFFFF",
      marginTop: 1,
    },
    cardBottomRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardNumber: {
      fontSize: 11.5,
      fontWeight: "700",
      color: "rgba(255, 255, 255, 0.7)",
      letterSpacing: 1.5,
    },
    cardVisaLogo: {
      fontSize: 15,
      fontWeight: "900",
      color: "#FFFFFF",
      fontStyle: "italic",
      letterSpacing: 0.5,
    },
    cardAddCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    cardAddTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    cardAddSub: {
      fontSize: 10.5,
      color: colors.secondary,
      marginTop: 2,
    },

    // 2 Quick Tiles (Mood & Alert)
    quickTilesRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 20,
    },
    quickTile: {
      flex: 1,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 14,
    },
    quickTileHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    quickTileLabel: {
      fontSize: 10,
      fontWeight: "900",
      color: "#10B981",
      letterSpacing: 0.5,
    },
    quickTileIconCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    quickTileTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 2,
    },
    quickTileSub: {
      fontSize: 10.5,
      color: colors.secondary,
      lineHeight: 14,
    },

    // Monthly Arc Gauge
    monthlyArcCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    monthlyArcHeader: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 12,
    },
    arcGaugeContainer: {
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 6,
    },
    arcOuterTrack: {
      width: "100%",
      height: 8,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderRadius: 4,
      overflow: "hidden",
      marginBottom: 10,
    },
    arcActiveFill: {
      height: "100%",
      backgroundColor: "#10B981",
      borderRadius: 4,
    },
    arcCenterContent: {
      alignItems: "center",
    },
    arcCashOutLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    arcCashOutPct: {
      fontSize: 28,
      fontWeight: "900",
      color: colors.text,
      marginVertical: 2,
    },
    arcCashOutSub: {
      fontSize: 11,
      fontWeight: "700",
      color: "#10B981",
    },
    arcBudgetMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    arcBudgetMetaLabel: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    arcBudgetMetaValue: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
      marginTop: 2,
    },
    arcActionsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 14,
    },
    arcAddSpendingBtn: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      backgroundColor: "#10B981",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    arcAddSpendingBtnText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: "#052e16",
    },
    arcTopUpBtn: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderColor: colors.border,
      borderWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    arcTopUpBtnText: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
    },

    // Weekly Chart
    weeklyChartCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    chartToggleRow: {
      flexDirection: "row",
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      borderRadius: 12,
      padding: 3,
      marginBottom: 14,
      width: 160,
    },
    chartToggleBtn: {
      flex: 1,
      paddingVertical: 5,
      alignItems: "center",
      borderRadius: 9,
    },
    chartToggleActive: {
      backgroundColor: "#10B981",
    },
    chartToggleText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    chartToggleActiveText: {
      color: "#052e16",
      fontWeight: "900",
    },
    chartAmountHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 14,
    },
    chartLargeAmount: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
    },
    chartTrendRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    chartTrendText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: "#10B981",
    },
    chartPeriodDropdown: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 9,
    },
    chartPeriodDropdownText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.text,
    },
    barsContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      height: 110,
      paddingTop: 8,
    },
    barColumn: {
      flex: 1,
      alignItems: "center",
      height: "100%",
      justifyContent: "flex-end",
    },
    barTrack: {
      width: 16,
      height: 85,
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderRadius: 5,
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    barFill: {
      width: "100%",
      borderRadius: 5,
    },
    barLabel: {
      fontSize: 9.5,
      fontWeight: "700",
      color: colors.secondary,
      marginTop: 5,
    },
    barLabelActive: {
      color: "#34D399",
      fontWeight: "900",
    },

    // Auto-Plan Builder
    autoPlanCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    autoPlanTitle: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
    },
    autoPlanSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
      marginBottom: 12,
    },
    donutCenterBox: {
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 10,
    },
    donutRingGraphic: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 12,
      borderColor: "#10B981",
      alignItems: "center",
      justifyContent: "center",
      borderTopColor: "#F59E0B",
      borderRightColor: "#38BDF8",
      borderBottomColor: "#A855F7",
    },
    donutInnerCutout: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    donutTotalLabel: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.5,
    },
    donutTotalValue: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.text,
      marginTop: 2,
    },
    slidersContainer: {
      gap: 10,
      marginVertical: 10,
    },
    sliderRow: {},
    sliderHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    sliderName: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.text,
    },
    sliderValue: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    sliderTrack: {
      height: 6,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderRadius: 3,
      position: "relative",
    },
    sliderFill: {
      height: "100%",
      borderRadius: 3,
    },
    sliderThumb: {
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: "#FFFFFF",
      position: "absolute",
      top: -4,
      marginLeft: -7,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 3,
      elevation: 3,
    },
    autoPlanFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    autoPlanAllocationLabel: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    autoPlanAllocationValue: {
      fontSize: 13,
      fontWeight: "900",
      color: "#10B981",
    },
    recalculateBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: "#10B981",
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 9,
    },
    recalculateBtnText: {
      fontSize: 11.5,
      fontWeight: "900",
      color: "#052e16",
    },

    // Gamification
    gamificationCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    gamificationHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    saverLevelBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(251, 191, 36, 0.12)",
      borderColor: "rgba(251, 191, 36, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 9,
    },
    saverLevelText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: "#FBBF24",
    },
    streakStatsRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    streakBox: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderRadius: 14,
      padding: 12,
      alignItems: "center",
    },
    streakNumber: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
      marginVertical: 2,
    },
    streakLabel: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
    },
    badgesTitle: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    badgesRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 14,
    },
    badgeCard: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 10,
      alignItems: "center",
    },
    badgeName: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.text,
      marginTop: 4,
      textAlign: "center",
    },
    habitsTitle: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    habitsContainer: {
      gap: 8,
    },
    habitRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 10,
    },
    habitIconCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      alignItems: "center",
      justifyContent: "center",
    },
    habitTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
    },
    habitSub: {
      fontSize: 10,
      color: colors.secondary,
      marginTop: 1,
    },
    habitCheckbox: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    habitChecked: {
      backgroundColor: "#10B981",
      borderColor: "#10B981",
    },

    next7DaysBadge: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 5,
    },
    next7DaysText: {
      fontSize: 9.5,
      fontWeight: "800",
      color: "#10B981",
    },
    billRowCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 14,
      padding: 12,
      marginBottom: 8,
    },
    billIconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    billLogoLetter: {
      fontSize: 16,
      fontWeight: "900",
      color: "#E50914",
    },
    billItemTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    billItemSub: {
      fontSize: 10.5,
      color: colors.secondary,
      marginTop: 1,
    },
    billItemAmount: {
      fontSize: 13.5,
      fontWeight: "900",
      color: colors.text,
    },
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
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      gap: 8,
    },
    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      minWidth: 0,
    },
    brandTitle: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.2,
    },
    brandSub: {
      fontSize: 8.5,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 1.2,
      marginTop: 1,
    },
    topRightActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
    },
    stealthToggleBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.14)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
    },
    privacyToggleBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    panBadgeHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    panBadgeHeaderText: {
      fontSize: 8.5,
      fontWeight: "900",
      color: colors.green,
      letterSpacing: 0.5,
    },
    proBadgeHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: "rgba(245, 158, 11, 0.15)",
      paddingHorizontal: 6,
      paddingVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(245, 158, 11, 0.35)",
    },
    proBadgeHeaderText: {
      fontSize: 9.5,
      fontWeight: "900",
      letterSpacing: 0.5,
      color: "#FBBF24",
    },
    liveSyncPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 6,
      paddingVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    liveDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: colors.green,
      marginRight: 4,
    },
    liveSyncText: {
      fontSize: 8.5,
      fontWeight: "800",
      color: colors.green,
      letterSpacing: 0.5,
    },
    notifBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      position: "relative",
    },
    notifBadge: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: colors.rose,
      position: "absolute",
      top: 6,
      right: 6,
    },

    // Hero Total Net Worth Card
    heroCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 18,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.22)",
      marginBottom: 14,
      position: "relative",
      overflow: "hidden",
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.15,
      shadowRadius: 14,
      elevation: 6,
    },
    heroGlowCorner: {
      position: "absolute",
      top: -30,
      right: -30,
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: "rgba(56, 189, 248, 0.1)",
    },
    heroHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    heroLabel: {
      fontSize: 10.5,
      fontWeight: "900",
      color: colors.secondary,
      letterSpacing: 1.5,
    },
    savingsBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 10,
      gap: 4,
    },
    savingsRateText: {
      fontSize: 10.5,
      fontWeight: "800",
      color: colors.green,
    },
    heroNetWorth: {
      fontSize: 32,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.5,
      marginBottom: 4,
    },
    heroDataSub: {
      fontSize: 11.5,
      color: colors.secondary,
      marginBottom: 12,
    },
    netWorthOptionalBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.2)",
      marginBottom: 10,
    },
    netWorthOptionalText: {
      fontSize: 11,
      color: colors.primary,
      flex: 1,
      lineHeight: 16,
    },
    heroBreakdownRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
    },
    heroTagAssets: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(16, 185, 129, 0.08)",
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 10,
      gap: 5,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.2)",
    },
    heroTagAssetsText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.green,
    },
    heroTagDebt: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(244, 63, 94, 0.08)",
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 10,
      gap: 5,
      borderWidth: 1,
      borderColor: "rgba(244, 63, 94, 0.2)",
    },
    heroTagDebtText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.rose,
    },
    freshnessRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.06)",
    },
    freshnessText: {
      fontSize: 10,
      color: colors.muted,
      fontWeight: "600",
    },

    // Monthly Inflow & Outflow Side-by-Side
    monthlyFlowRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 14,
    },
    flowCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    flowCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    flowCardLabel: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
    },
    flowIconCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    flowCardValue: {
      fontSize: 19,
      fontWeight: "900",
      letterSpacing: -0.3,
      marginBottom: 4,
    },
    flowAccessibleSub: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
    },
    flowSubText: {
      fontSize: 10,
      fontWeight: "700",
    },

    // Budget Hero Card
    budgetHeroCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 14,
    },
    budgetHeroTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    budgetHeroTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },
    budgetHeroSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    budgetStatusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
    },
    statusBadgeSafe: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
    },
    statusBadgeWatch: {
      backgroundColor: "rgba(245, 158, 11, 0.12)",
    },
    statusBadgeOver: {
      backgroundColor: "rgba(244, 63, 94, 0.12)",
    },
    budgetStatusBadgeText: {
      fontSize: 10,
      fontWeight: "800",
    },
    budgetProgressBarTrack: {
      height: 7,
      borderRadius: 3.5,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      overflow: "hidden",
      marginBottom: 8,
    },
    budgetProgressBarFill: {
      height: "100%",
      borderRadius: 3.5,
    },
    budgetMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    budgetMetaLeft: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    budgetMetaRight: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.muted,
    },
    emptyBudgetRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
    },
    emptyBudgetTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    emptyBudgetDesc: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 2,
    },
    createBudgetBtn: {
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderColor: colors.primary,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    createBudgetBtnText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
    },

    // Prominent Primary Action Buttons
    primaryActionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    primaryActionBtn: {
      flex: 1.2,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 14,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    primaryActionBtnText: {
      fontSize: 13.5,
      fontWeight: "900",
      color: "#000",
      letterSpacing: 0.2,
    },
    secondaryActionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.card,
      paddingVertical: 13,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryActionBtnText: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.2,
    },

    // Copilot Quick Launcher
    copilotHeroBar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      marginBottom: 20,
      position: "relative",
      overflow: "hidden",
      shadowColor: colors.green,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 10,
      elevation: 3,
    },
    copilotHeroGlow: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      backgroundColor: colors.green,
      opacity: 0.8,
    },
    copilotHeroIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
    },
    copilotHeroTitle: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.3,
    },
    copilotHeroDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: colors.green,
    },
    copilotHeroSub: {
      fontSize: 10.5,
      color: colors.secondary,
      fontWeight: "600",
      marginTop: 2,
    },
    copilotHeroActionBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.green,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      gap: 4,
    },
    copilotHeroActionText: {
      fontSize: 10.5,
      fontWeight: "800",
      color: "#000",
    },

    // Upcoming Payments Section
    infoCircleBtn: {
      padding: 4,
    },
    upcomingContainer: {
      gap: 10,
      marginBottom: 22,
    },
    upcomingMiniCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    upcomingTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    urgencyPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    urgencyRose: {
      backgroundColor: "rgba(244, 63, 94, 0.15)",
    },
    urgencyText: {
      fontSize: 9.5,
      fontWeight: "800",
    },
    upcomingDueDate: {
      fontSize: 10,
      color: colors.muted,
      fontWeight: "600",
    },
    upcomingBodyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    upcomingItemTitle: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 2,
    },
    upcomingTagsText: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    upcomingItemAmount: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.rose,
    },

    // Financial Portfolio Stack
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.2,
    },
    sectionSub: {
      fontSize: 10.5,
      fontWeight: "600",
      color: colors.secondary,
      marginTop: 2,
    },
    sectionLink: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.primary,
    },
    assetStack: {
      gap: 10,
      marginBottom: 24,
    },
    assetRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    assetIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    assetName: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
    },
    assetSub: {
      fontSize: 10.5,
      fontWeight: "600",
      color: colors.secondary,
      marginTop: 2,
    },
    assetValue: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },

    // FinTech Grid
    fintechContainer: {
      marginBottom: 24,
    },
    fintechRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 10,
    },
    fintechCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 136,
      justifyContent: "space-between",
    },
    cardPressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
    },
    fintechIconBox: {
      width: 38,
      height: 38,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    fintechCardTitle: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    fintechCardDesc: {
      fontSize: 10,
      color: colors.secondary,
      marginTop: 2,
      lineHeight: 14,
    },
    fintechActionPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      alignSelf: "flex-start",
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.3)",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      marginTop: 8,
    },
    fintechActionText: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.primary,
    },

    // Activity List
    activityStack: {
      gap: 8,
      marginBottom: 20,
    },
    emptyBox: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
      marginTop: 8,
    },
    emptySub: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 4,
      textAlign: "center",
    },
    txItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    txIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    txMerchant: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    txMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 2,
    },
    txCategory: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
    },
    txDot: {
      marginHorizontal: 4,
      fontSize: 9,
      color: colors.muted,
    },
    txMethod: {
      fontSize: 10,
      color: colors.muted,
    },
    txAmount: {
      fontSize: 13.5,
      fontWeight: "900",
      letterSpacing: -0.2,
    },

    // Floating Undo Toast
    undoToastWrap: {
      position: "absolute",
      bottom: 24,
      left: 16,
      right: 16,
      alignItems: "center",
      zIndex: 9999,
    },
    undoToast: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#182234",
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.4)",
      maxWidth: 500,
      width: "100%",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 8,
      gap: 10,
    },
    undoToastMessage: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: "700",
      color: "#FFFFFF",
    },
    undoActionBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
    },
    undoActionText: {
      fontSize: 11,
      fontWeight: "900",
      color: "#000",
    },

    // Fast Transaction Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.7)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      maxHeight: "88%",
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      alignSelf: "center",
      marginBottom: 14,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 17,
      fontWeight: "900",
      color: colors.text,
    },
    modalSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    modalCloseBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },
    segmentedRow: {
      flexDirection: "row",
      backgroundColor: colors.background,
      borderRadius: 10,
      padding: 3,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: "center",
      borderRadius: 8,
    },
    segmentBtnActive: {
      backgroundColor: colors.rose,
    },
    segmentBtnActiveGreen: {
      backgroundColor: colors.green,
    },
    segmentBtnText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.muted,
    },
    segmentBtnTextActive: {
      color: "#FFFFFF",
    },
    amountInputRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      marginBottom: 10,
    },
    amountCurrencySymbol: {
      fontSize: 26,
      fontWeight: "900",
      color: colors.text,
      marginRight: 6,
    },
    amountInput: {
      flex: 1,
      fontSize: 26,
      fontWeight: "900",
      color: colors.text,
      paddingVertical: 10,
    },
    quickChipsRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 12,
    },
    quickChip: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      paddingVertical: 6,
      borderRadius: 8,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    quickChipText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
    },
    catChip: {
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    catChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    catChipText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    accountChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    accountChipSelected: {
      borderColor: colors.primary,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
    },
    accountChipText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    inputBox: {
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 13,
      marginBottom: 12,
    },
    primaryModalBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      height: 48,
      borderRadius: 12,
      marginTop: 4,
      gap: 8,
    },
    primaryModalBtnText: {
      fontSize: 13.5,
      fontWeight: "900",
      color: "#000",
    },
    secondaryModalBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      height: 44,
      borderRadius: 12,
      marginVertical: 8,
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryModalBtnText: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
    },
    quickFillBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginBottom: 10,
    },
    quickFillText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.primary,
    },
    previewCard: {
      backgroundColor: colors.background,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 8,
    },
    previewHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    previewBankText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    previewCountText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.primary,
    },
    previewTotals: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    neutralTransferBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
      padding: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.2)",
      marginBottom: 12,
    },
    neutralTransferBannerText: {
      fontSize: 11,
      color: colors.primary,
      flex: 1,
      lineHeight: 15,
    },

    // Center Reminders Modal (Image 6 reference)
    modalOverlayCenter: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.75)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    reminderModalCard: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: 22,
      padding: 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalCloseBtnCorner: {
      position: "absolute",
      top: 16,
      right: 16,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    modalGraphicBox: {
      marginVertical: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    modalClockCircle: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderWidth: 2,
      borderColor: "#38BDF8",
      alignItems: "center",
      justifyContent: "center",
    },
    modalHeading: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    modalSubheading: {
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.secondary,
      textAlign: "center",
      marginBottom: 10,
    },
    modalBody: {
      fontSize: 12.5,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 18,
      marginBottom: 20,
    },
    modalContinueBtn: {
      width: "100%",
      backgroundColor: "#0D9488",
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
    },
    modalContinueBtnText: {
      fontSize: 14.5,
      fontWeight: "800",
      color: "#FFFFFF",
    },

    // AA Modal specific
    bankList: {
      gap: 8,
    },
    bankOption: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    bankOptionSelected: {
      borderColor: colors.primary,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
    },
    bankOptionText: {
      fontSize: 12.5,
      color: colors.secondary,
      fontWeight: "700",
    },
    otpNoticeBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      padding: 12,
      borderRadius: 12,
      gap: 10,
      marginBottom: 14,
    },
    otpNoticeText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.green,
      flex: 1,
    },
    discoveredAccItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      padding: 10,
      borderRadius: 10,
      marginBottom: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    discoveredAccName: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
    },
    discoveredAccSub: {
      fontSize: 9,
      fontWeight: "800",
      color: colors.secondary,
      marginTop: 2,
    },
    discoveredAccBalance: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    sampleSmsChip: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      gap: 6,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sampleSmsText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.text,
    },
    smsExtractedRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginVertical: 8,
    },
    smsExtractedMerchant: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },
    smsExtractedAmount: {
      fontSize: 15,
      fontWeight: "900",
    },
    smsMetaRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 6,
    },
    smsTag: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.secondary,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    smsLiveBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      gap: 5,
    },
    pulseGreenDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#10B981",
    },
    smsLiveBadgeText: {
      fontSize: 10,
      fontWeight: "900",
      color: "#10B981",
      letterSpacing: 0.8,
    },
    smsPresetCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 4,
    },
    smsPresetHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    smsPresetTitle: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.text,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    smsPresetPill: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      marginRight: 8,
      alignItems: "center",
    },
    smsPresetBank: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    smsPresetAmount: {
      fontSize: 11.5,
      fontWeight: "900",
      marginTop: 2,
    },
  });
