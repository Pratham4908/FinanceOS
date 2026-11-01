import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  calculateFxMarkup,
  convertCurrency,
  getCurrency,
  SUPPORTED_CURRENCIES,
} from "../lib/currencyConverter";

interface TravelCurrencyConverterModalProps {
  visible: boolean;
  onClose: () => void;
  isTravelModeActive?: boolean;
  onToggleTravelMode?: (active: boolean, selectedCurrency: string) => void;
}

export const TravelCurrencyConverterModal: React.FC<TravelCurrencyConverterModalProps> = ({
  visible,
  onClose,
  isTravelModeActive = false,
  onToggleTravelMode,
}) => {
  const [sourceCode, setSourceCode] = useState<string>("USD");
  const [targetCode, setTargetCode] = useState<string>("INR");
  const [amountStr, setAmountStr] = useState<string>("100");
  const [markupPercent, setMarkupPercent] = useState<number>(1.5);
  const [travelMode, setTravelMode] = useState<boolean>(isTravelModeActive);

  const parsedAmount = parseFloat(amountStr) || 0;
  const converted = convertCurrency(parsedAmount, sourceCode, targetCode);

  const fxBreakdown = calculateFxMarkup(
    sourceCode === "INR" ? converted : parsedAmount,
    sourceCode === "INR" ? targetCode : sourceCode,
    markupPercent
  );

  const sourceCurr = getCurrency(sourceCode);
  const targetCurr = getCurrency(targetCode);

  const handleSwap = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    const temp = sourceCode;
    setSourceCode(targetCode);
    setTargetCode(temp);
  };

  const handleToggleMode = (val: boolean) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}
    setTravelMode(val);
    if (onToggleTravelMode) {
      onToggleTravelMode(val, sourceCode === "INR" ? targetCode : sourceCode);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="airplane" size={20} color="#38BDF8" />
              </View>
              <View>
                <Text style={styles.title}>GLOBAL FX & TRAVEL WALLET</Text>
                <Text style={styles.subtitle}>Real-Time Cross-Currency Conversion</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Travel Wallet Mode Toggle Banner */}
            <View style={styles.travelBanner}>
              <View style={styles.bannerLeft}>
                <Text style={styles.bannerTitle}>GLOBAL TRAVEL WALLET MODE</Text>
                <Text style={styles.bannerSub}>
                  Displays dual-currency conversions across all dashboard items
                </Text>
              </View>
              <Switch
                value={travelMode}
                onValueChange={handleToggleMode}
                trackColor={{ false: "#334155", true: "#38BDF8" }}
                thumbColor={travelMode ? "#FFFFFF" : "#94A3B8"}
              />
            </View>

            {/* Currency Swap Converter Box */}
            <View style={styles.converterCard}>
              {/* Source Input */}
              <View style={styles.currencyRow}>
                <View style={styles.currencyMeta}>
                  <Text style={styles.flagEmoji}>{sourceCurr.flag}</Text>
                  <Text style={styles.codeText}>{sourceCurr.code}</Text>
                </View>
                <TextInput
                  value={amountStr}
                  onChangeText={setAmountStr}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#64748B"
                  style={styles.amountInput}
                />
              </View>

              {/* Swap Button */}
              <View style={styles.swapDividerRow}>
                <View style={styles.swapDividerLine} />
                <Pressable onPress={handleSwap} style={styles.swapBtn}>
                  <Ionicons name="swap-vertical" size={16} color="#38BDF8" />
                </Pressable>
                <View style={styles.swapDividerLine} />
              </View>

              {/* Target Result */}
              <View style={styles.currencyRow}>
                <View style={styles.currencyMeta}>
                  <Text style={styles.flagEmoji}>{targetCurr.flag}</Text>
                  <Text style={styles.codeText}>{targetCurr.code}</Text>
                </View>
                <Text style={[styles.amountInput, { color: "#34D399" }]}>
                  {targetCurr.symbol}{converted.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            {/* Foreign Currency Selector Grid */}
            <View style={styles.currenciesGridSection}>
              <Text style={styles.sectionHeader}>SELECT DESTINATION CURRENCY</Text>
              <View style={styles.chipsWrap}>
                {SUPPORTED_CURRENCIES.filter((c) => c.code !== "INR").map((c) => {
                  const isSelected = sourceCode === c.code || targetCode === c.code;
                  return (
                    <Pressable
                      key={c.code}
                      onPress={() => {
                        if (sourceCode === "INR") setTargetCode(c.code);
                        else setSourceCode(c.code);
                      }}
                      style={[
                        styles.currencyChip,
                        isSelected && styles.currencyChipActive,
                      ]}
                    >
                      <Text style={styles.chipFlag}>{c.flag}</Text>
                      <Text style={[styles.chipCode, isSelected && styles.chipCodeActive]}>
                        {c.code}
                      </Text>
                      <Text style={styles.chipRate}>₹{c.rateToInr}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Card FX Mark-up Surcharge Breakdown */}
            <View style={styles.fxCard}>
              <Text style={styles.sectionHeader}>CARD FOREX SURCHARGE CALCULATOR</Text>
              <View style={styles.markupOptionsRow}>
                {[
                  { label: "0% Zero-Forex Card", value: 0 },
                  { label: "1.5% Premium Card", value: 1.5 },
                  { label: "3.5% Standard Bank", value: 3.5 },
                ].map((opt) => (
                  <Pressable
                    key={opt.value}
                    onPress={() => setMarkupPercent(opt.value)}
                    style={[
                      styles.markupPill,
                      markupPercent === opt.value && styles.markupPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.markupPillText,
                        markupPercent === opt.value && styles.markupPillTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.fxSummaryRows}>
                <View style={styles.fxRow}>
                  <Text style={styles.fxRowLabel}>Base Transaction Amount</Text>
                  <Text style={styles.fxRowValue}>₹{fxBreakdown.baseInr.toLocaleString("en-IN")}</Text>
                </View>
                <View style={styles.fxRow}>
                  <Text style={styles.fxRowLabel}>Bank FX Fee ({markupPercent}%)</Text>
                  <Text style={[styles.fxRowValue, { color: "#F87171" }]}>
                    +₹{fxBreakdown.markupInr.toLocaleString("en-IN")}
                  </Text>
                </View>
                <View style={[styles.fxRow, styles.fxRowTotal]}>
                  <Text style={styles.fxTotalLabel}>Total Incurred in INR</Text>
                  <Text style={styles.fxTotalValue}>₹{fxBreakdown.totalInr.toLocaleString("en-IN")}</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#0A0E17",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 36 : 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingBottom: 24,
    gap: 14,
  },
  travelBanner: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerLeft: {
    flex: 1,
    marginRight: 12,
  },
  bannerTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: "#38BDF8",
    letterSpacing: 0.6,
  },
  bannerSub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
    lineHeight: 15,
  },
  converterCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 10,
  },
  currencyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  currencyMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  flagEmoji: {
    fontSize: 22,
  },
  codeText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  amountInput: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    minWidth: 120,
    textAlign: "right",
  },
  swapDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  swapDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  swapBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 10,
  },
  currenciesGridSection: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  currencyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  currencyChipActive: {
    borderColor: "#38BDF8",
    backgroundColor: "rgba(56, 189, 248, 0.15)",
  },
  chipFlag: {
    fontSize: 13,
  },
  chipCode: {
    fontSize: 11,
    fontWeight: "800",
    color: "#94A3B8",
  },
  chipCodeActive: {
    color: "#FFFFFF",
  },
  chipRate: {
    fontSize: 9,
    color: "#64748B",
  },
  fxCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 10,
  },
  markupOptionsRow: {
    flexDirection: "row",
    gap: 6,
  },
  markupPill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  markupPillActive: {
    backgroundColor: "rgba(56, 189, 248, 0.18)",
    borderColor: "#38BDF8",
  },
  markupPillText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
    textAlign: "center",
  },
  markupPillTextActive: {
    color: "#38BDF8",
    fontWeight: "800",
  },
  fxSummaryRows: {
    backgroundColor: "#0D131F",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  fxRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fxRowTotal: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    paddingTop: 8,
    marginTop: 4,
  },
  fxRowLabel: {
    fontSize: 11,
    color: "#94A3B8",
  },
  fxRowValue: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  fxTotalLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  fxTotalValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#34D399",
  },
});

