import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import { colors, useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import {
  validatePAN,
  verifyAndSyncPAN,
  getLinkedPANData,
  saveLinkedPANData,
  unlinkPAN,
  PANVerificationData,
  calculateTaxMetrics,
  computeLiveLedgerMetrics,
  parseAISData,
  AISRecord,
} from "@/lib/panSync";
import { useFinanceStore } from "@/lib/store";

export default function PANVerificationScreen() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [panInput, setPanInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [panData, setPanData] = useState<PANVerificationData | null>(null);

  // Modal states for real data management
  const [showAisModal, setShowAisModal] = useState(false);
  const [aisRawInput, setAisRawInput] = useState("");
  const [showTaxEditModal, setShowTaxEditModal] = useState(false);
  const [editIncome, setEditIncome] = useState("");
  const [editTds, setEditTds] = useState("");
  const [editAdvanceTax, setEditAdvanceTax] = useState("");

  const { accounts, assets, holdings, liabilities } = useFinanceStore();

  const loadData = useCallback(async () => {
    setFetchingData(true);
    try {
      const data = await getLinkedPANData();
      if (data) {
        // Re-calculate live ledger numbers so it reflects live accounts and assets
        const live = computeLiveLedgerMetrics();
        const updatedData: PANVerificationData = {
          ...data,
          totalLiquidBalance: live.totalLiquid,
          totalInvestmentsValue: live.totalInvestments,
          totalFdValue: live.totalFDs,
          totalLiabilitiesValue: live.totalLiabilities,
          netWorth: live.netWorth,
          accountsFound: live.accountsCount,
          lastAutoSyncedAt: new Date().toISOString(),
        };
        setPanData(updatedData);
        setPanInput(updatedData.pan);
        setNameInput(updatedData.fullName);
        setEditIncome(String(updatedData.taxMetrics?.estimatedAnnualIncome || live.estimatedIncome || 0));
        setEditTds(String(updatedData.taxMetrics?.tdsDeducted || 0));
        setEditAdvanceTax(String(updatedData.taxMetrics?.advanceTaxPaid || 0));
        void saveLinkedPANData(updatedData);
      } else {
        setPanData(null);
      }
    } finally {
      setFetchingData(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const validation = validatePAN(panInput);

  const handleVerifyAndSync = async () => {
    if (!validation.valid) {
      Alert.alert("Invalid PAN", validation.error || "Please enter a valid 10-character PAN number.");
      return;
    }

    setLoading(true);
    try {
      const result = await verifyAndSyncPAN(
        panInput,
        nameInput.trim() || "Verified Account Holder"
      );

      if (result.success) {
        Alert.alert(
          "PAN Financial Records Linked",
          result.message +
            `\n\n• Bank Accounts: ${result.summary?.accountsSynced}\n• Live Transactions: ${result.summary?.transactionsSynced}\n• Demat / MF Portfolios: ${result.summary?.investmentsSynced}\n• Fixed Deposits: ${result.summary?.fdsSynced}\n• Liabilities: ${result.summary?.liabilitiesSynced}`
        );
        await loadData();
      } else {
        Alert.alert("Verification Failed", result.message);
      }
    } catch (err: any) {
      Alert.alert("Sync Error", err?.message || "Could not complete PAN verification.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTaxEdits = async () => {
    if (!panData) return;
    const income = Number(editIncome) || 0;
    const tds = Number(editTds) || 0;
    const adv = Number(editAdvanceTax) || 0;

    const newMetrics = calculateTaxMetrics(income, tds, adv);
    const updated: PANVerificationData = {
      ...panData,
      taxMetrics: newMetrics,
      lastAutoSyncedAt: new Date().toISOString(),
    };

    setPanData(updated);
    await saveLinkedPANData(updated);
    setShowTaxEditModal(false);
    Alert.alert("Tax Ledger Updated", "Real tax figures and regime comparison recalculated successfully.");
  };

  const handleImportAIS = async () => {
    if (!aisRawInput.trim()) {
      Alert.alert("Empty Input", "Please paste AIS JSON or 26AS data from the Income Tax portal.");
      return;
    }

    const records = parseAISData(aisRawInput);
    if (records.length === 0) {
      Alert.alert("Parse Error", "No recognizable TDS or tax credit records found in the pasted data.");
      return;
    }

    const totalTdsFromAis = records.reduce((sum, r) => sum + r.tdsAmount, 0);
    const totalGrossFromAis = records.reduce((sum, r) => sum + r.amount, 0);

    if (panData) {
      const currentIncome = totalGrossFromAis > 0 ? totalGrossFromAis : (panData.taxMetrics?.estimatedAnnualIncome || 0);
      const newMetrics = calculateTaxMetrics(currentIncome, totalTdsFromAis, panData.taxMetrics?.advanceTaxPaid || 0);

      const updated: PANVerificationData = {
        ...panData,
        taxMetrics: newMetrics,
        aisRecords: records,
        lastAutoSyncedAt: new Date().toISOString(),
      };
      setPanData(updated);
      await saveLinkedPANData(updated);
      setAisRawInput("");
      setShowAisModal(false);

      Alert.alert(
        "AIS Statement Imported",
        `Parsed ${records.length} regulatory tax records!\nTotal TDS Verified: ${formatINR(totalTdsFromAis)}\nTax records updated live.`
      );
    }
  };

  const handleUnlink = () => {
    Alert.alert(
      "Unlink PAN Card",
      "Are you sure you want to decouple this PAN identity? Your recorded transactions will remain in your vault.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unlink",
          style: "destructive",
          onPress: async () => {
            await unlinkPAN();
            setPanData(null);
            setPanInput("");
            setNameInput("");
            Alert.alert("Unlinked", "PAN card decoupled successfully.");
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={s.screen}
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          },
        ]}
      >
        {/* Navigation Bar */}
        <View style={s.navHeader}>
          <Pressable
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            style={({ pressed }) => [s.backBtn, pressed && s.btnPressed]}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)/home");
              }
            }}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={s.title}>PAN Tax & Assets Vault</Text>
            <Text style={s.sub}>Direct NSDL & ITD regulatory discovery</Text>
          </View>
        </View>

        {fetchingData ? (
          <View style={s.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={s.loaderText}>Querying verification ledger…</Text>
          </View>
        ) : panData && panData.isVerified ? (
          /* VERIFIED OBSIDIAN METAL PAN CARD UI */
          <View>
            <View style={s.metalCard}>
              <View style={s.metalHeader}>
                <View>
                  <Text style={s.govtText}>INCOME TAX DEPARTMENT</Text>
                  <Text style={s.govtSub}>GOVT. OF INDIA</Text>
                </View>
                <View style={s.verifiedChip}>
                  <Ionicons name="shield-checkmark" size={14} color={colors.green} />
                  <Text style={s.verifiedChipText}>VERIFIED ITD</Text>
                </View>
              </View>

              {/* Holographic Chip */}
              <View style={s.chipSim}>
                <View style={s.chipLine} />
                <View style={[s.chipLine, { top: 12 }]} />
              </View>

              {/* PAN Number */}
              <Text style={s.panDisplayNumber}>
                {panData.pan.slice(0, 5)} {panData.pan.slice(5, 9)} {panData.pan.slice(9)}
              </Text>

              {/* Holder Name & Type */}
              <View style={s.metalFooter}>
                <View>
                  <Text style={s.metalLabel}>NAME</Text>
                  <Text style={s.metalVal}>{panData.fullName.toUpperCase()}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={s.metalLabel}>ENTITY</Text>
                  <Text style={s.metalVal}>{panData.panType.toUpperCase()}</Text>
                </View>
              </View>
            </View>

            {/* Live Net Worth Header Badge */}
            <View style={s.nwHeroRow}>
              <View>
                <Text style={s.nwHeroLabel}>LINKED NET WORTH</Text>
                <Text style={s.nwHeroValue}>{formatINR(panData.netWorth)}</Text>
              </View>
              <View style={s.autoSyncPill}>
                <View style={s.greenDot} />
                <Text style={s.autoSyncText}>REAL LEDGER SYNCED</Text>
              </View>
            </View>

            {/* Income Tax & 26AS Assessment Breakdown */}
            <View style={s.sectionCard}>
              <View style={s.sectionCardHeader}>
                <View style={[s.iconBox, { backgroundColor: "rgba(129, 140, 248, 0.15)" }]}>
                  <Ionicons name="receipt-outline" size={20} color={colors.violet} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={s.sectionCardTitle}>Income Tax & 26AS Summary</Text>
                  <Text style={s.sectionCardSub}>Assessment Year 2026-27 (FY 2025-26)</Text>
                </View>
                <Pressable
                  style={s.editTaxBtn}
                  onPress={() => setShowTaxEditModal(true)}
                >
                  <Ionicons name="create-outline" size={14} color={colors.primary} />
                  <Text style={s.editTaxText}>Edit Tax</Text>
                </Pressable>
              </View>

              <View style={s.taxGrid}>
                <View style={s.taxCol}>
                  <Text style={s.taxLabel}>Gross Annual Income</Text>
                  <Text style={s.taxVal}>
                    {formatINR(panData.taxMetrics?.estimatedAnnualIncome || 0)}
                  </Text>
                </View>
                <View style={s.taxCol}>
                  <Text style={s.taxLabel}>TDS Deducted (26AS)</Text>
                  <Text style={[s.taxVal, { color: colors.green }]}>
                    {formatINR(panData.taxMetrics?.tdsDeducted || 0)}
                  </Text>
                </View>
                <View style={s.taxCol}>
                  <Text style={s.taxLabel}>New Regime Tax (115BAC)</Text>
                  <Text style={s.taxVal}>
                    {formatINR(panData.taxMetrics?.newRegimeTax || 0)}
                  </Text>
                </View>
                <View style={s.taxCol}>
                  <Text style={s.taxLabel}>Old Regime Tax</Text>
                  <Text style={s.taxVal}>
                    {formatINR(panData.taxMetrics?.oldRegimeTax || 0)}
                  </Text>
                </View>
              </View>

              {/* Tax Recommendation Banner */}
              <View style={s.taxBanner}>
                <Ionicons name="bulb" size={16} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={s.taxBannerTitle}>
                    {(panData.taxMetrics?.taxSaving || 0) > 0
                      ? `${panData.taxMetrics?.recommendedRegime} Saves You ${formatINR(panData.taxMetrics?.taxSaving || 0)}`
                      : `Recommended: ${panData.taxMetrics?.recommendedRegime || "New Regime"}`}
                  </Text>
                  <Text style={s.taxBannerSub}>
                    {panData.taxMetrics && panData.taxMetrics.estimatedRefundOrDue > 0
                      ? `Expected Tax Refund: +${formatINR(panData.taxMetrics.estimatedRefundOrDue)}`
                      : panData.taxMetrics && panData.taxMetrics.estimatedRefundOrDue < 0
                      ? `Net Tax Payable: ${formatINR(Math.abs(panData.taxMetrics.estimatedRefundOrDue))}`
                      : "Tax obligations reconciled with zero outstanding dues."}
                  </Text>
                </View>
              </View>

              {/* AIS Action Bar */}
              <View style={s.aisActionsRow}>
                <Pressable
                  style={s.aisBtn}
                  onPress={() => setShowAisModal(true)}
                >
                  <Ionicons name="document-text-outline" size={14} color={colors.primary} />
                  <Text style={s.aisBtnText}>Import 26AS / AIS JSON</Text>
                </Pressable>
                {panData.aisRecords && panData.aisRecords.length > 0 && (
                  <View style={s.aisCountBadge}>
                    <Text style={s.aisCountText}>{panData.aisRecords.length} records parsed</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Interlinked Entities Summary */}
            <View style={s.sectionCard}>
              <View style={s.sectionCardHeader}>
                <View style={[s.iconBox, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                  <Ionicons name="link-outline" size={20} color={colors.green} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={s.sectionCardTitle}>Interlinked Real Ledger</Text>
                  <Text style={s.sectionCardSub}>Live accounts matched with PAN {panData.pan}</Text>
                </View>
                <Pressable
                  style={s.linkAccBtn}
                  onPress={() => router.push("/accounts" as any)}
                >
                  <Ionicons name="add" size={14} color={colors.green} />
                  <Text style={s.linkAccText}>Add Bank</Text>
                </Pressable>
              </View>

              <View style={s.linkedEntitiesStack}>
                <View style={s.linkedEntityItem}>
                  <Ionicons name="business-outline" size={18} color={colors.primary} />
                  <Text style={s.entityName}>Bank Accounts ({accounts.length})</Text>
                  <Text style={s.entityVal}>{formatINR(panData.totalLiquidBalance)}</Text>
                </View>
                <View style={s.linkedEntityItem}>
                  <Ionicons name="trending-up-outline" size={18} color={colors.green} />
                  <Text style={s.entityName}>Demat & MF Portfolios ({holdings.length})</Text>
                  <Text style={s.entityVal}>{formatINR(panData.totalInvestmentsValue)}</Text>
                </View>
                <View style={s.linkedEntityItem}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.gold} />
                  <Text style={s.entityName}>Fixed Deposits ({assets.length})</Text>
                  <Text style={s.entityVal}>{formatINR(panData.totalFdValue)}</Text>
                </View>
                <View style={s.linkedEntityItem}>
                  <Ionicons name="card-outline" size={18} color={colors.rose} />
                  <Text style={s.entityName}>Credit & Loans ({liabilities.length})</Text>
                  <Text style={[s.entityVal, { color: colors.rose }]}>-{formatINR(panData.totalLiabilitiesValue)}</Text>
                </View>
              </View>
            </View>

            {/* Action Buttons */}
            <Pressable
              style={[s.primaryBtn, loading && { opacity: 0.6 }]}
              onPress={loadData}
              disabled={loading}
            >
              <Ionicons name="sync" size={18} color="#000" />
              <Text style={s.primaryBtnText}>Refresh Live Ledger Values</Text>
            </Pressable>

            <Pressable style={s.unlinkBtn} onPress={handleUnlink}>
              <Ionicons name="close-circle-outline" size={16} color={colors.rose} />
              <Text style={s.unlinkText}>Unlink PAN Card</Text>
            </Pressable>
          </View>
        ) : (
          /* PAN LINKING FORM */
          <View>
            <View style={s.infoBanner}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.infoBannerTitle}>Real Financial Identity Linking</Text>
                <Text style={s.infoBannerSub}>
                  Link your real PAN card to aggregate all genuine bank accounts, Demat portfolios, mutual fund folios, FDs, and live income tax calculations in your secure vault.
                </Text>
              </View>
            </View>

            <View style={s.formCard}>
              <Text style={s.inputLabel}>1. Real PAN Card Number</Text>
              <TextInput
                style={[s.inputBox, { textTransform: "uppercase", letterSpacing: 2, fontSize: 16, fontWeight: "900" }]}
                placeholder="e.g. ABCPE1234F"
                placeholderTextColor={colors.muted}
                maxLength={10}
                autoCapitalize="characters"
                value={panInput}
                onChangeText={(t) => setPanInput(t.toUpperCase())}
              />
              {panInput.length > 0 && (
                <Text
                  style={[
                    s.validationText,
                    { color: validation.valid ? colors.green : colors.rose },
                  ]}
                >
                  {validation.valid ? `✓ Valid PAN (${validation.panType})` : validation.error}
                </Text>
              )}

              <Text style={[s.inputLabel, { marginTop: 14 }]}>2. Legal Name as per PAN Card</Text>
              <TextInput
                style={s.inputBox}
                placeholder="e.g. Your Full Legal Name"
                placeholderTextColor={colors.muted}
                value={nameInput}
                onChangeText={setNameInput}
              />

              <Pressable
                style={[s.primaryBtn, { marginTop: 18 }, loading && { opacity: 0.6 }]}
                onPress={handleVerifyAndSync}
                disabled={loading}
              >
                <Ionicons name="shield-checkmark" size={18} color="#000" />
                <Text style={s.primaryBtnText}>
                  {loading ? "Discovering & Interlinking..." : "Verify & Interlink PAN"}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Modal: Edit Real Tax Details */}
        <Modal visible={showTaxEditModal} transparent animationType="slide">
          <View style={s.modalOverlay}>
            <View style={s.modalSheet}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>Edit Real Tax Figures</Text>
                <Pressable onPress={() => setShowTaxEditModal(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <Text style={s.modalSub}>
                Update your actual Gross Annual Income and TDS from Form 16 / 26AS for FY 2025-26.
              </Text>

              <Text style={s.modalLabel}>Gross Annual Income (₹)</Text>
              <TextInput
                style={s.modalInput}
                keyboardType="numeric"
                value={editIncome}
                onChangeText={setEditIncome}
                placeholder="e.g. 500000"
                placeholderTextColor={colors.muted}
              />

              <Text style={s.modalLabel}>TDS Deducted at Source (₹)</Text>
              <TextInput
                style={s.modalInput}
                keyboardType="numeric"
                value={editTds}
                onChangeText={setEditTds}
                placeholder="e.g. 25000"
                placeholderTextColor={colors.muted}
              />

              <Text style={s.modalLabel}>Advance Tax Paid (₹)</Text>
              <TextInput
                style={s.modalInput}
                keyboardType="numeric"
                value={editAdvanceTax}
                onChangeText={setEditAdvanceTax}
                placeholder="0"
                placeholderTextColor={colors.muted}
              />

              <Pressable style={s.primaryBtn} onPress={handleSaveTaxEdits}>
                <Text style={s.primaryBtnText}>Recalculate & Save</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Modal: Import 26AS / AIS JSON */}
        <Modal visible={showAisModal} transparent animationType="slide">
          <View style={s.modalOverlay}>
            <View style={s.modalSheet}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>Import AIS / Form 26AS</Text>
                <Pressable onPress={() => setShowAisModal(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <Text style={s.modalSub}>
                Paste JSON or CSV statement downloaded from incometax.gov.in (AIS / TIS / 26AS).
              </Text>

              <TextInput
                style={[s.modalInput, { height: 120, textAlignVertical: "top" }]}
                multiline
                placeholder='[{"category":"Salary (192)","source":"Employer Inc","amount":1800000,"tdsAmount":195000}]'
                placeholderTextColor={colors.muted}
                value={aisRawInput}
                onChangeText={setAisRawInput}
              />

              <Pressable
                style={[s.sampleFillBtn, { marginBottom: 12 }]}
                onPress={() => {
                  setAisRawInput(
                    JSON.stringify([
                      { category: "Salary (192)", source: "Tech Innovations Ltd", amount: 1850000, tdsAmount: 192000 },
                      { category: "Interest (194A)", source: "HDFC Bank Ltd", amount: 24500, tdsAmount: 2450 },
                      { category: "Dividend (194K)", source: "Parag Parikh MF", amount: 12000, tdsAmount: 1200 },
                    ])
                  );
                }}
              >
                <Ionicons name="sparkles" size={13} color={colors.primary} />
                <Text style={s.sampleFillText}>Paste Sample AIS Regulatory JSON</Text>
              </Pressable>

              <Pressable style={s.primaryBtn} onPress={handleImportAIS}>
                <Text style={s.primaryBtnText}>Parse & Sync Tax Credits</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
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
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  loaderBox: {
    alignItems: "center",
    paddingVertical: 80,
  },
  loaderText: {
    fontSize: 13,
    color: colors.secondary,
    marginTop: 12,
  },

  // Metal Obsidian PAN Card
  metalCard: {
    backgroundColor: "#101625",
    borderRadius: 22,
    padding: 22,
    borderWidth: 1.5,
    borderColor: "rgba(245, 158, 11, 0.35)",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
    position: "relative",
  },
  metalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  govtText: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.gold,
    letterSpacing: 1.2,
  },
  govtSub: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.secondary,
    letterSpacing: 1,
    marginTop: 1,
  },
  verifiedChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  verifiedChipText: {
    fontSize: 9,
    fontWeight: "900",
    color: colors.green,
    letterSpacing: 0.5,
  },
  chipSim: {
    width: 36,
    height: 28,
    borderRadius: 6,
    backgroundColor: "rgba(245, 158, 11, 0.25)",
    borderWidth: 1,
    borderColor: colors.gold,
    marginBottom: 18,
    overflow: "hidden",
  },
  chipLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.gold,
    top: 6,
    opacity: 0.6,
  },
  panDisplayNumber: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 3,
    marginBottom: 18,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  metalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  metalLabel: {
    fontSize: 8,
    fontWeight: "900",
    color: colors.muted,
    letterSpacing: 1,
  },
  metalVal: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: 0.5,
    marginTop: 2,
  },

  // Live NW Hero Row
  nwHeroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  nwHeroLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  nwHeroValue: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  autoSyncPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
  },
  autoSyncText: {
    fontSize: 9,
    fontWeight: "900",
    color: colors.green,
    letterSpacing: 0.5,
  },

  // Section Cards
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  sectionCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionCardTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  sectionCardSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 1,
  },
  editTaxBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
  },
  editTaxText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
  },
  linkAccBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  linkAccText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.green,
  },
  taxGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  taxCol: {
    width: "48%",
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  taxLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.secondary,
  },
  taxVal: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
    marginTop: 4,
  },
  taxBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
  },
  taxBannerTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.primary,
  },
  taxBannerSub: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
    marginTop: 2,
  },
  aisActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  aisBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  aisBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  aisCountBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  aisCountText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.green,
  },
  linkedEntitiesStack: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  linkedEntityItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  entityName: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  entityVal: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },

  // Buttons
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: 16,
    gap: 8,
    marginBottom: 12,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#000",
  },
  unlinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
  },
  unlinkText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.rose,
  },

  // Form
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
    marginBottom: 18,
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.primary,
  },
  infoBannerSub: {
    fontSize: 11,
    color: colors.secondary,
    lineHeight: 16,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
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
  },
  validationText: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 6,
  },
  sampleFillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    alignSelf: "flex-start",
  },
  sampleFillText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
  },

  // Modal Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.cardElevated,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.text,
  },
  modalSub: {
    fontSize: 11,
    color: colors.secondary,
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.secondary,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    color: colors.text,
    fontSize: 13,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
});
