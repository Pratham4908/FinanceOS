import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateForexRemittance, SupportedCurrency } from "@/lib/forexRemittanceTracker";
import * as Haptics from "expo-haptics";

const CURRENCIES: SupportedCurrency[] = ["USD", "EUR", "GBP", "AED"];
const AMOUNT_PRESETS = [1500, 3000, 5000, 10000];

export function ForexInwardRemittanceCard() {
  const { colors, isLight } = useTheme();
  const [currency, setCurrency] = useState<SupportedCurrency>("USD");
  const [amount, setAmount] = useState<number>(5000);
  const [isFintech, setIsFintech] = useState<boolean>(true);

  const report = useMemo(
    () =>
      calculateForexRemittance({
        invoiceAmountForeignCurrency: amount,
        currency,
        interbankExchangeRateInr: currency === "USD" ? 84.0 : currency === "EUR" ? 91.5 : currency === "GBP" ? 107.0 : 22.8,
        receivingChannel: isFintech ? "fintech_direct_wise_skydo" : "traditional_bank_swift",
      }),
    [amount, currency, isFintech]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#131b19",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#a7f3d0" : "#047857",
          shadowColor: "#059669",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isLight ? 0.08 : 0.25,
          shadowRadius: 10,
          elevation: 3,
        },
        headerRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        },
        titleContainer: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },
        iconBubble: {
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
          alignItems: "center",
          justifyContent: "center",
        },
        cardTitle: {
          fontSize: 16,
          fontWeight: "700",
          color: colors.text,
        },
        subHeader: {
          fontSize: 12,
          color: colors.secondary,
        },
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#dcfce7" : "#064e3b",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#047857" : "#6ee7b7",
        },
        channelRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 10,
        },
        channelBtn: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1e293b",
        },
        channelBtnActive: {
          backgroundColor: isLight ? "#dcfce7" : "#047857",
        },
        channelText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        channelTextActive: {
          color: isLight ? "#047857" : "#ffffff",
          fontWeight: "800",
        },
        heroBox: {
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#86efac" : "#065f46",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#047857" : "#6ee7b7",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#047857" : "#34d399",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        compRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        compCol: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1b2521",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#283832",
        },
        compTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        compVal: {
          fontSize: 13,
          fontWeight: "800",
          color: colors.text,
        },
        compSub: {
          fontSize: 10,
          color: colors.secondary,
          marginTop: 2,
        },
        chipsRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 10,
        },
        chip: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1b2923",
        },
        chipActive: {
          backgroundColor: isLight ? "#dcfce7" : "#065f46",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#047857" : "#a7f3d0",
          fontWeight: "800",
        },
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#ecfdf5" : "#043729",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#047857" : "#a7f3d0",
          lineHeight: 15,
        },
      }),
    [colors, isLight]
  );

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <View style={s.titleContainer}>
          <View style={s.iconBubble}>
            <Ionicons name="globe" size={18} color={isLight ? "#059669" : "#34d399"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Inward Forex & FIRC Sentinel</Text>
            <Text style={s.subHeader}>Export Remittance & Bank Spread</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="document-text" size={12} color={isLight ? "#047857" : "#6ee7b7"} />
          <Text style={s.badgeText}>LUT Zero-Rated</Text>
        </View>
      </View>

      {/* Channel Switcher */}
      <View style={s.channelRow}>
        <Pressable
          style={[s.channelBtn, isFintech && s.channelBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setIsFintech(true);
          }}
        >
          <Text style={[s.channelText, isFintech && s.channelTextActive]}>
            ⚡ Direct Fintech (0.4% spread)
          </Text>
        </Pressable>
        <Pressable
          style={[s.channelBtn, !isFintech && s.channelBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setIsFintech(false);
          }}
        >
          <Text style={[s.channelText, !isFintech && s.channelTextActive]}>
            🏦 Traditional SWIFT (2.1% spread)
          </Text>
        </Pressable>
      </View>

      {/* Hero Actual INR Realized */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>ACTUAL INR BANK DEPOSIT REALIZED</Text>
        <Text style={s.heroValue}>₹{report.actualRealizedInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Spread Loss: ₹{report.forexMarkupLossInr.toLocaleString("en-IN")} ({report.forexMarkupRatePct}%) • Rate: ₹{report.interbankExchangeRateInr}/{currency}
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>18% GST SAVED (LUT)</Text>
          <Text style={[s.compVal, { color: isLight ? "#059669" : "#34d399" }]}>
            +₹{report.gstLutStatus.gstSavedInr.toLocaleString("en-IN")}
          </Text>
          <Text style={s.compSub}>Zero-rated export</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compTitle}>PURPOSE CODE</Text>
          <Text style={s.compVal}>P0802</Text>
          <Text style={s.compSub}>FIRC Auto-Generated</Text>
        </View>
      </View>

      {/* Currency Chips */}
      <View style={s.chipsRow}>
        {CURRENCIES.map((curr) => {
          const isActive = currency === curr;
          return (
            <Pressable
              key={curr}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setCurrency(curr);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>{curr}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Amount Chips */}
      <View style={s.chipsRow}>
        {AMOUNT_PRESETS.map((amt) => {
          const isActive = amount === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAmount(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                {currency} {amt.toLocaleString("en-IN")}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="shield-checkmark" size={16} color={isLight ? "#047857" : "#34d399"} />
        <Text style={s.footerText}>
          {report.purposeCodeDescription}. Keep e-FIRA on file for RBI export audit compliance.
        </Text>
      </View>
    </View>
  );
}

