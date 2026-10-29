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

import { colors, useTheme, ThemeColors } from "@/constants/theme";
import {
  formatINR,
  monthlyCashFlow,
  netWorth,
  totalAssets,
  totalLiabilities,
} from "@/lib/finance";
import { budgetStatus } from "@/lib/budget";
import { generateInsights } from "@/lib/insights";
import { useFinanceStore } from "@/lib/store";
import { BrandLogo } from "@/components/BrandLogo";
import { OnboardingModal } from "@/components/OnboardingModal";
import { getLinkedPANData, PANVerificationData } from "@/lib/panSync";
import {
  SUPPORTED_FIPS,
  initiateAAConsent,
  authorizeAndFetchAA,
  DiscoveredAccount,
} from "@/lib/accountAggregator";
import {
  parseBankStatement,
  importParsedStatement,
  ParsedStatementResult,
} from "@/lib/statementParser";
import {
  parseFinancialSMS,
  importParsedSMSAlert,
  SAMPLE_INDIAN_SMS_ALERTS,
  ParsedSMSAlert,
} from "@/lib/smsTracker";

export default function Home() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const {
    accounts,
    transactions,
    assets,
    liabilities,
    goals,
    budgets,
    holdings,
    recurring,
    alerts,
    fixedDeposits,
    savingsSweeps,
    refreshTransactions,
    refreshAccounts,
    isPremium,
    subscriptionTier,
    isAutoSyncing,
    triggerFullFinancialSync,
    hasCompletedOnboarding,
    completeOnboarding,
  } = useFinanceStore();

  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [linkedPan, setLinkedPan] = useState<PANVerificationData | null>(null);

  useEffect(() => {
    void getLinkedPANData().then(setLinkedPan);
  }, []);

  // Modal States for Indian FinTech Integrations
  const [showAAModal, setShowAAModal] = useState(false);
  const [aaStep, setAaStep] = useState<"select_bank" | "verify_code" | "confirm">("select_bank");
  const [selectedBank, setSelectedBank] = useState(SUPPORTED_FIPS[0]);
  const [mobileInput, setMobileInput] = useState("");
  const [securityCode, setSecurityCode] = useState("");
  const [aaLoading, setAaLoading] = useState(false);
  const [aaConsentHandle, setAaConsentHandle] = useState("");
  const [discoveredAccounts, setDiscoveredAccounts] = useState<DiscoveredAccount[]>([]);


  // Statement Parser Modal State
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [statementText, setStatementText] = useState("");
  const [parsedStatement, setParsedStatement] = useState<ParsedStatementResult | null>(null);
  const [stmtLoading, setStmtLoading] = useState(false);

  // SMS Tracker Modal State
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsInput, setSmsInput] = useState("");
  const [parsedSms, setParsedSms] = useState<ParsedSMSAlert | null>(null);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshTransactions(),
        refreshAccounts(),
        triggerFullFinancialSync().catch(() => {}),
        getLinkedPANData().then(setLinkedPan).catch(() => {}),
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
    };
  }, [accounts, assets, liabilities, transactions, holdings, fixedDeposits]);

  const recent = useMemo(() => {
    return transactions
      .slice()
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 5);
  }, [transactions]);

  // Account Aggregator Flow Handlers
  const handleStartAA = async () => {
    setAaLoading(true);
    try {
      const res = await initiateAAConsent(mobileInput, selectedBank.id);
      if (res.success) {
        setAaConsentHandle(res.consentHandle);
        setDiscoveredAccounts(res.discoveredAccounts);
        setAaStep("verify_code");
      }
    } catch (e: any) {
      Alert.alert("AA Handshake Error", e?.message || "Failed to initiate AA consent");
    } finally {
      setAaLoading(false);
    }
  };

  const handleVerifyAuthCode = async () => {
    if (!securityCode) {
      Alert.alert("Missing Code", "Please enter the verification code sent to your registered mobile.");
      return;
    }
    setAaLoading(true);
    try {
      const res = await authorizeAndFetchAA(aaConsentHandle, securityCode, discoveredAccounts);
      if (res.success) {
        Alert.alert("Bank Linked via AA", res.message);
        setShowAAModal(false);
        setAaStep("select_bank");
        setSecurityCode("");
        await refresh();
      }
    } catch (e: any) {
      Alert.alert("Verification Failed", e?.message || "Code verification failed");
    } finally {
      setAaLoading(false);
    }
  };


  // Statement Parser Handlers
  const handleParseStatement = () => {
    if (!statementText.trim()) {
      Alert.alert("Empty Statement", "Please paste statement text or CSV rows.");
      return;
    }
    const result = parseBankStatement(statementText);
    setParsedStatement(result);
  };

  const handleImportParsedStatement = async () => {
    if (!parsedStatement || parsedStatement.transactions.length === 0) return;
    setStmtLoading(true);
    try {
      const targetAcc = accounts[0]?.id || "a1";
      const { importedCount } = await importParsedStatement(targetAcc, parsedStatement.transactions);
      Alert.alert("Statement Imported", `Successfully synchronized ${importedCount} transactions to your ledger.`);
      setShowStatementModal(false);
      setStatementText("");
      setParsedStatement(null);
      await refresh();
    } catch (e: any) {
      Alert.alert("Import Failed", e?.message || "Could not save transactions");
    } finally {
      setStmtLoading(false);
    }
  };

  // SMS Parser Handlers
  const handleParseSMS = (textToParse?: string) => {
    const raw = textToParse || smsInput;
    if (!raw.trim()) {
      Alert.alert("Empty SMS", "Please paste an SMS alert.");
      return;
    }
    const alertData = parseFinancialSMS(raw);
    if (!alertData) {
      Alert.alert("Not a Bank Alert", "Could not detect a valid transactional bank SMS in this message.");
      return;
    }
    setParsedSms(alertData);
  };

  const handleImportSMSAlert = async () => {
    if (!parsedSms) return;
    try {
      await importParsedSMSAlert(parsedSms);
      Alert.alert("Transaction Recorded", `Imported ${parsedSms.type === "expense" ? "debit" : "credit"} of ${formatINR(parsedSms.amount)} for ${parsedSms.merchant}.`);
      setShowSmsModal(false);
      setParsedSms(null);
      setSmsInput("");
      await refresh();
    } catch (e: any) {
      Alert.alert("Save Failed", e?.message || "Could not record transaction");
    }
  };

  const getMerchantIcon = (merchant?: string, category?: string) => {
    const m = (merchant || "").toLowerCase();
    if (m.includes("swiggy") || m.includes("zomato") || category === "Food") return "restaurant-outline";
    if (m.includes("amazon") || m.includes("flipkart") || category === "Shopping") return "bag-handle-outline";
    if (m.includes("uber") || m.includes("ola") || category === "Transport") return "car-outline";
    if (m.includes("salary") || category === "Salary") return "cash-outline";
    if (m.includes("netflix") || m.includes("spotify")) return "play-circle-outline";
    if (m.includes("electricity") || m.includes("power") || category === "Bills") return "flash-outline";
    if (category === "Investments" || m.includes("sip")) return "trending-up-outline";
    return "receipt-outline";
  };

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 80,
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
        {/* Top Header Bar */}
        <View style={s.topBar}>
          <View style={s.brandRow}>
            <BrandLogo size="sm" />
            <View style={{ marginLeft: 10, flexShrink: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Text style={s.brandTitle} numberOfLines={1}>FinanceOS</Text>
                {linkedPan?.isVerified && (
                  <View style={s.panBadgeHeader}>
                    <Ionicons name="checkmark-circle" size={10} color={colors.green} />
                    <Text style={s.panBadgeHeaderText}>PAN</Text>
                  </View>
                )}
              </View>
              <Text style={s.brandSub} numberOfLines={1}>INTELLIGENT WEALTH LEDGER</Text>
            </View>
          </View>

          <View style={s.topRightActions}>
            <Pressable
              style={s.proBadgeHeader}
              onPress={() => router.push("/premium")}
              accessibilityRole="button"
              accessibilityLabel="Membership Perks"
            >
              <Ionicons name="sparkles" size={11} color="#FBBF24" />
              <Text style={s.proBadgeHeaderText}>
                {subscriptionTier === "elite" ? "ELITE" : isPremium ? "PRO" : "PRO"}
              </Text>
            </Pressable>

            <Pressable
              style={s.liveSyncPill}
              onPress={async () => {
                try {
                  const res = await triggerFullFinancialSync();
                  Alert.alert(
                    "Bank Auto-Sync Live",
                    `Auto-sync complete!\n\n• Bank Accounts: ${res.accountsSynced}\n• Live Ingested Transactions: ${res.newTransactionsCount}\n• PAN Tax Ledger: Updated`
                  );
                } catch (err: any) {
                  Alert.alert("Auto-Sync Error", err?.message || "Sync failed");
                }
              }}
              disabled={isAutoSyncing}
              accessibilityRole="button"
              accessibilityLabel="Trigger Financial Auto-Sync"
            >
              {isAutoSyncing ? (
                <ActivityIndicator
                  size="small"
                  color={colors.green}
                  style={{ marginRight: 4, transform: [{ scale: 0.6 }] }}
                />
              ) : (
                <View style={s.liveDot} />
              )}
              <Text style={s.liveSyncText}>{isAutoSyncing ? "SYNC..." : "SYNC"}</Text>
            </Pressable>

            <Pressable
              style={s.notifBtn}
              onPress={() => router.push("/alerts" as any)}
            >
              <Ionicons name="notifications-outline" size={18} color={colors.text} />
              {alerts.filter((a) => !a.read).length > 0 && <View style={s.notifBadge} />}
            </Pressable>
          </View>
        </View>

                {/* FinancesOS AI Copilot Quick Launcher Bar */}
        <Pressable
          style={s.copilotHeroBar}
          onPress={() => router.push("/copilot" as any)}
          accessibilityRole="button"
          accessibilityLabel="Ask FinancesOS AI Copilot"
        >
          <View style={s.copilotHeroGlow} />
          <View style={s.copilotHeroIconWrap}>
            <Ionicons name="sparkles" size={16} color={colors.green} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={s.copilotHeroTitle}>FinancesOS AI Copilot</Text>
              <View style={s.copilotHeroDot} />
            </View>
            <Text style={s.copilotHeroSub} numberOfLines={1}>
              Ask: "How much can I spend this week?"
            </Text>
          </View>
          <View style={s.copilotHeroActionBtn}>
            <Text style={s.copilotHeroActionText}>Ask Copilot</Text>
            <Ionicons name="arrow-forward" size={12} color="#000" />
          </View>
        </Pressable>

        {/* Obsidian Net Worth Hero Card */}
        <View style={s.heroCard}>
          <View style={s.heroGlowCorner} />
          <View style={s.heroHeader}>
            <Text style={s.heroLabel}>TOTAL NET WORTH</Text>
            <View style={s.savingsBadge}>
              <Ionicons name="trending-up" size={13} color={colors.green} />
              <Text style={s.savingsRateText}>
                {metrics.savingsRate >= 0 ? `+${metrics.savingsRate.toFixed(0)}% saved` : "Deficit"}
              </Text>
            </View>
          </View>

          <Text style={s.heroNetWorth}>{formatINR(metrics.nw)}</Text>

          <View style={s.heroBreakdownRow}>
            <View style={s.heroTagAssets}>
              <Ionicons name="arrow-up-circle" size={14} color={colors.green} />
              <Text style={s.heroTagAssetsText} numberOfLines={1}>
                Assets {formatINR(metrics.assetsTotal)}
              </Text>
            </View>
            <View style={s.heroTagDebt}>
              <Ionicons name="arrow-down-circle" size={14} color={colors.rose} />
              <Text style={s.heroTagDebtText} numberOfLines={1}>
                Liabilities {formatINR(metrics.liabilitiesTotal)}
              </Text>
            </View>
          </View>

          {/* Cashflow Bar */}
          <View style={s.cashflowContainer}>
            <View style={s.cashflowLabels}>
              <Text style={s.cashflowSubText}>Monthly Flow</Text>
              <Text style={s.cashflowValueText}>
                <Text style={{ color: colors.green }}>+{formatINR(metrics.income)}</Text>
                {"  /  "}
                <Text style={{ color: colors.rose }}>-{formatINR(metrics.expenses)}</Text>
              </Text>
            </View>
            <View style={s.cashflowTrack}>
              <View
                style={[
                  s.cashflowProgress,
                  {
                    width: `${Math.min(
                      100,
                      Math.max(8, metrics.income ? (metrics.expenses / metrics.income) * 100 : 50)
                    )}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Financial Assets Breakdown Portfolio */}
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
              <Text style={s.assetSub} numberOfLines={1}>{accounts.filter((a) => a.type !== "credit_card").length} linked bank accounts</Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>{formatINR(metrics.cash)}</Text>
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
            <Text style={s.assetValue} numberOfLines={1}>{formatINR(metrics.investmentValue)}</Text>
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
            <Text style={[s.assetValue, { color: colors.green }]} numberOfLines={1}>{formatINR(metrics.savingsPool)}</Text>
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
            <Text style={s.assetValue} numberOfLines={1}>{formatINR(metrics.fdValue)}</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Credit & Liabilities */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/debt" as any)}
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
            <Text style={[s.assetValue, { color: colors.rose }]} numberOfLines={1}>-{formatINR(metrics.liabilitiesTotal)}</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>
        </View>

        {/* Indian FinTech Integration Power Hub */}
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionTitle}>FinTech Integrations</Text>
            <Text style={s.sectionSub}>RBI AA, Statements, SMS & PAN</Text>
          </View>
        </View>

        <View style={s.fintechContainer}>
          <View style={s.fintechRow}>
            {/* Account Aggregator */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => {
                setAaStep("select_bank");
                setShowAAModal(true);
              }}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                <Ionicons name="flash" size={22} color={colors.primary} />
              </View>
              <Text style={s.fintechCardTitle}>Account Aggregator</Text>
              <Text style={s.fintechCardDesc}>Link HDFC, SBI, ICICI</Text>
              <View style={s.fintechActionPill}>
                <Text style={s.fintechActionText}>Link Banks</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.primary} />
              </View>
            </Pressable>

            {/* Statement Parser */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => setShowStatementModal(true)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                <Ionicons name="document-text" size={22} color={colors.green} />
              </View>
              <Text style={s.fintechCardTitle}>Statement Parser</Text>
              <Text style={s.fintechCardDesc}>CSV & PDF auto-extractor</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(16, 185, 129, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.green }]}>Import</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.green} />
              </View>
            </Pressable>
          </View>

          <View style={s.fintechRow}>
            {/* SMS Auto-Tracker */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => setShowSmsModal(true)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(245, 158, 11, 0.15)" }]}>
                <Ionicons name="chatbubble-ellipses" size={22} color={colors.gold} />
              </View>
              <Text style={s.fintechCardTitle}>SMS Auto-Sync</Text>
              <Text style={s.fintechCardDesc}>Live UPI & Card alerts</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(245, 158, 11, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.gold }]}>Track SMS</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.gold} />
              </View>
            </Pressable>

            {/* PAN Verification Hub */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => router.push("/pan-verification" as any)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(129, 140, 248, 0.15)" }]}>
                <Ionicons name="finger-print" size={22} color={colors.violet} />
              </View>
              <Text style={s.fintechCardTitle}>PAN & Tax Hub</Text>
              <Text style={s.fintechCardDesc}>Verify, 26AS & AIS</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(129, 140, 248, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.violet }]}>Tax Center</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.violet} />
              </View>
            </Pressable>
          </View>
        </View>

        {/* Recent Enriched Activity */}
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
              <Text style={s.emptySub}>Link bank via Account Aggregator or import statement</Text>
            </View>
          ) : (
            recent.map((tx) => {
              const isIncome = tx.type === "income";
              const iconName = getMerchantIcon(tx.merchant, tx.category);

              return (
                <View key={tx.id} style={s.txItem}>
                  <View
                    style={[
                      s.txIconBox,
                      {
                        backgroundColor: isIncome
                          ? "rgba(16, 185, 129, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                      },
                    ]}
                  >
                    <Ionicons
                      name={iconName as any}
                      size={20}
                      color={isIncome ? colors.green : colors.text}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.txMerchant} numberOfLines={1}>
                      {tx.merchant || tx.category || "Transaction"}
                    </Text>
                    <View style={s.txMetaRow}>
                      <Text style={s.txCategory}>{tx.category}</Text>
                      <Text style={s.txDot}>•</Text>
                      <Text style={s.txMethod}>{tx.paymentMethod || "UPI"}</Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      s.txAmount,
                      { color: isIncome ? colors.green : colors.text },
                    ]}
                  >
                    {isIncome ? "+" : "-"}
                    {formatINR(tx.amount)}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* ACCOUNT AGGREGATOR CONSENT MODAL */}
      <Modal
        visible={showAAModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAAModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAAModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>RBI Account Aggregator</Text>
                <Text style={s.modalSub}>Consent-based direct bank integration</Text>
              </View>
              <Pressable
                onPress={() => setShowAAModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {aaStep === "select_bank" ? (
              <ScrollView style={{ maxHeight: 420 }}>
                <Text style={s.inputLabel}>1. Select Your Bank (FIP)</Text>
                <View style={s.bankList}>
                  {SUPPORTED_FIPS.map((bank) => {
                    const isSelected = selectedBank.id === bank.id;
                    return (
                      <Pressable
                        key={bank.id}
                        style={[s.bankOption, isSelected && s.bankOptionSelected]}
                        onPress={() => setSelectedBank(bank)}
                      >
                        <Ionicons
                          name={bank.logo as any}
                          size={22}
                          color={isSelected ? colors.primary : colors.secondary}
                        />
                        <Text
                          style={[
                            s.bankOptionText,
                            isSelected && { color: colors.text, fontWeight: "900" },
                          ]}
                        >
                          {bank.name}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={colors.primary}
                            style={{ marginLeft: "auto" }}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[s.inputLabel, { marginTop: 16 }]}>
                  2. Registered Mobile Number
                </Text>
                <TextInput
                  style={s.inputBox}
                  keyboardType="phone-pad"
                  value={mobileInput}
                  onChangeText={setMobileInput}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={colors.muted}
                />

                <Pressable
                  style={[s.primaryModalBtn, aaLoading && { opacity: 0.6 }]}
                  onPress={handleStartAA}
                  disabled={aaLoading}
                >
                  <Text style={s.primaryModalBtnText}>
                    {aaLoading ? "Connecting with FIP..." : "Send Consent Code"}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#000" />
                </Pressable>
              </ScrollView>
            ) : (
              <View>
                <View style={s.otpNoticeBox}>
                  <Ionicons name="shield-checkmark" size={20} color={colors.green} />
                  <Text style={s.otpNoticeText}>
                    Enter verification OTP sent to +91 ******{mobileInput.slice(-4) || "XXXX"}
                  </Text>
                </View>

                <Text style={s.inputLabel}>Enter Verification Code</Text>
                <TextInput
                  style={[s.inputBox, { fontSize: 24, textAlign: "center", letterSpacing: 8 }]}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={securityCode}
                  onChangeText={setSecurityCode}
                  placeholder="••••"
                  placeholderTextColor={colors.muted}
                  autoFocus
                />

                <Text style={[s.inputLabel, { marginTop: 12 }]}>
                  Discovered Accounts ({discoveredAccounts.length})
                </Text>
                {discoveredAccounts.map((acc) => (
                  <View key={acc.accRefNumber} style={s.discoveredAccItem}>
                    <Ionicons name="business" size={18} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={s.discoveredAccName}>{acc.bankName} ({acc.maskedAccNumber})</Text>
                      <Text style={s.discoveredAccSub}>{acc.subType.toUpperCase()}</Text>
                    </View>
                    <Text style={s.discoveredAccBalance}>{formatINR(acc.balance)}</Text>
                  </View>
                ))}

                <Pressable
                  style={[s.primaryModalBtn, { marginTop: 18 }, aaLoading && { opacity: 0.6 }]}
                  onPress={handleVerifyAuthCode}
                  disabled={aaLoading}
                >
                  <Text style={s.primaryModalBtnText}>
                    {aaLoading ? "Synchronizing Records..." : "Authorize & Fetch Ledger"}
                  </Text>
                </Pressable>
              </View>
            )}

          </View>
        </View>
      </Modal>

      {/* STATEMENT PARSER MODAL */}
      <Modal
        visible={showStatementModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowStatementModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowStatementModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Bank Statement Parser</Text>
                <Text style={s.modalSub}>Auto-detects HDFC, SBI, ICICI & Axis</Text>
              </View>
              <Pressable
                onPress={() => setShowStatementModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={s.inputLabel}>Paste CSV rows or statement extract</Text>
              <TextInput
                style={[s.inputBox, { height: 110, textAlignVertical: "top" }]}
                multiline
                value={statementText}
                onChangeText={setStatementText}
                placeholder="Paste CSV lines e.g.:&#10;15/10/2026, Swiggy Food, 450.00, 0.00&#10;16/10/2026, Salary Credit, 0.00, 145000.00"
                placeholderTextColor={colors.muted}
              />

              <Pressable
                style={s.quickFillBtn}
                onPress={() => {
                  setStatementText(
                    `15/10/2026, UPI/429102/swiggy@icici, 450.00, 0.00, 184550.00\n16/10/2026, Salary Credit NEFT ACME, 0.00, 145000.00, 329550.00\n18/10/2026, Amazon India POS 4012, 2499.00, 0.00, 327051.00\n19/10/2026, Tata Power Electricity, 2400.00, 0.00, 324651.00`
                  );
                }}
              >
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={s.quickFillText}>Load Sample Indian Statement</Text>
              </Pressable>

              <Pressable style={s.secondaryModalBtn} onPress={handleParseStatement}>
                <Ionicons name="analytics" size={16} color={colors.text} />
                <Text style={s.secondaryModalBtnText}>Parse & Preview Transactions</Text>
              </Pressable>

              {parsedStatement && (
                <View style={s.previewCard}>
                  <View style={s.previewHeader}>
                    <Text style={s.previewBankText}>{parsedStatement.detectedBank}</Text>
                    <Text style={s.previewCountText}>
                      {parsedStatement.totalTransactions} transactions found
                    </Text>
                  </View>

                  <View style={s.previewTotals}>
                    <Text style={{ color: colors.green, fontWeight: "800", fontSize: 13 }}>
                      Credits: +{formatINR(parsedStatement.totalCredits)}
                    </Text>
                    <Text style={{ color: colors.rose, fontWeight: "800", fontSize: 13 }}>
                      Debits: -{formatINR(parsedStatement.totalDebits)}
                    </Text>
                  </View>

                  <Pressable
                    style={[s.primaryModalBtn, { marginTop: 14 }]}
                    onPress={handleImportParsedStatement}
                    disabled={stmtLoading}
                  >
                    <Text style={s.primaryModalBtnText}>
                      {stmtLoading ? "Importing to Ledger..." : "Confirm & Sync into Cloud"}
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* SMS AUTO-TRACKER MODAL */}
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
                <Text style={s.modalTitle}>SMS Transaction Auto-Tracker</Text>
                <Text style={s.modalSub}>Instant NLP extraction for Indian Bank SMS</Text>
              </View>
              <Pressable
                onPress={() => setShowSmsModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={s.inputLabel}>Quick Test with Sample Bank SMS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                {SAMPLE_INDIAN_SMS_ALERTS.map((sample, idx) => (
                  <Pressable
                    key={idx}
                    style={s.sampleSmsChip}
                    onPress={() => {
                      setSmsInput(sample);
                      handleParseSMS(sample);
                    }}
                  >
                    <Ionicons name="chatbubble-outline" size={12} color={colors.primary} />
                    <Text style={s.sampleSmsText} numberOfLines={1}>
                      {sample.substring(0, 32)}...
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={[s.inputLabel, { marginTop: 10 }]}>Paste SMS message</Text>
              <TextInput
                style={[s.inputBox, { height: 80, textAlignVertical: "top" }]}
                multiline
                value={smsInput}
                onChangeText={(txt) => {
                  setSmsInput(txt);
                  if (txt.length > 20) handleParseSMS(txt);
                }}
                placeholder="e.g. Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY via UPI..."
                placeholderTextColor={colors.muted}
              />

              {parsedSms && (
                <View style={s.previewCard}>
                  <Text style={s.previewBankText}>Extracted Transaction</Text>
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
            </ScrollView>
          </View>
        </View>
      </Modal>

      <OnboardingModal
        visible={!hasCompletedOnboarding}
        onClose={() => void completeOnboarding()}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  panBadgeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  panBadgeHeaderText: {
    fontSize: 9,
    fontWeight: "900",
    color: colors.green,
    letterSpacing: 0.5,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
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
    fontSize: 9,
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
  proBadgeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  proBadgeHeaderText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: "#FBBF24",
  },
  liveSyncPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginRight: 4,
  },
  liveSyncText: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.green,
    letterSpacing: 0.5,
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    position: "relative",
  },
  notifBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.rose,
    position: "absolute",
    top: 7,
    right: 7,
  },

  // Obsidian Net Worth Hero Card
  copilotHeroBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    marginBottom: 16,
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
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  copilotHeroTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: 0.3,
  },
  copilotHeroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
  },
  copilotHeroSub: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: "600",
    marginTop: 2,
  },
  copilotHeroActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.green,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  copilotHeroActionText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#000",
  },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.22)",
    marginBottom: 24,
    position: "relative",
    overflow: "hidden",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  heroGlowCorner: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.secondary,
    letterSpacing: 1.5,
  },
  savingsBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  savingsRateText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.green,
  },
  heroNetWorth: {
    fontSize: 36,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  heroBreakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 18,
  },
  heroTagAssets: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 12,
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
    paddingVertical: 7,
    borderRadius: 12,
    gap: 5,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.2)",
  },
  heroTagDebtText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.rose,
  },
  cashflowContainer: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  cashflowLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cashflowSubText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondary,
  },
  cashflowValueText: {
    fontSize: 11,
    fontWeight: "800",
  },
  cashflowTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    overflow: "hidden",
  },
  cashflowProgress: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },

  // Sections
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },

  // FinTech Grid & Rows
  fintechContainer: {
    marginBottom: 24,
  },
  fintechRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  fintechCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 146,
    justifyContent: "space-between",
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  fintechIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  fintechCardTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
    minHeight: 34,
  },
  fintechCardDesc: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
    marginBottom: 8,
    minHeight: 26,
  },
  fintechActionPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
    marginTop: "auto",
  },
  fintechActionText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primary,
  },

  // Asset Stack
  assetStack: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 26,
    gap: 14,
  },
  assetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  assetIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  assetName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  assetSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  assetValue: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
    textAlign: "right",
    flexShrink: 0,
  },

  // Activity Stack
  activityStack: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  txItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  txIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  txMerchant: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  txMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  txCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
  },
  txDot: {
    fontSize: 10,
    color: colors.muted,
  },
  txMethod: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.muted,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: "900",
    textAlign: "right",
    flexShrink: 0,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 4,
    textAlign: "center",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.cardElevated,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.muted,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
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
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.secondary,
    marginBottom: 8,
  },
  inputBox: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
    color: colors.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  bankList: {
    gap: 8,
  },
  bankOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  bankOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: "rgba(56, 189, 248, 0.08)",
  },
  bankOptionText: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: "700",
  },
  primaryModalBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: 14,
    marginTop: 8,
    gap: 8,
  },
  primaryModalBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#000",
  },
  secondaryModalBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 46,
    borderRadius: 14,
    marginVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryModalBtnText: {
    fontSize: 13,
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
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  previewCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  previewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  previewBankText: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
  },
  previewCountText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  previewTotals: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  otpNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    padding: 12,
    borderRadius: 12,
    gap: 10,
    marginBottom: 16,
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
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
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
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
  },
  sampleSmsChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sampleSmsText: {
    fontSize: 11,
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
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
  },
  smsExtractedAmount: {
    fontSize: 16,
    fontWeight: "900",
  },
  smsMetaRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  smsTag: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.secondary,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
});
