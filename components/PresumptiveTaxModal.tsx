import React, { useState, useMemo } from "react";
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculatePresumptiveTax } from "@/lib/presumptiveTax44ada";
import * as Haptics from "expo-haptics";

interface PresumptiveTaxModalProps {
  visible: boolean;
  onClose: () => void;
  initialGrossReceipts?: number;
}

const PRESET_RECEIPTS = [1500000, 2500000, 4000000, 6000000];

export function PresumptiveTaxModal({
  visible,
  onClose,
  initialGrossReceipts = 2500000,
}: PresumptiveTaxModalProps) {
  const { colors, isLight } = useTheme();
  const [grossReceipts, setGrossReceipts] = useState<number>(initialGrossReceipts);

  const report = useMemo(() => {
    return calculatePresumptiveTax({
      grossProfessionalReceipts: grossReceipts,
    });
  }, [grossReceipts]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        overlay: {
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          justifyContent: "flex-end",
        },
        container: {
          backgroundColor: isLight ? "#ffffff" : "#111827",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          maxHeight: "88%",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 32,
        },
        handle: {
          width: 40,
          height: 4,
          borderRadius: 2,
          backgroundColor: isLight ? "#d1d5db" : "#374151",
          alignSelf: "center",
          marginBottom: 16,
        },
        headerRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        },
        title: {
          fontSize: 18,
          fontWeight: "800",
          color: colors.text,
        },
        subTitle: {
          fontSize: 12,
          color: colors.secondary,
          marginTop: 2,
        },
        heroBox: {
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
          borderRadius: 16,
          padding: 16,
          alignItems: "center",
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#a7f3d0" : "#047857",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#065f46" : "#6ee7b7",
          marginBottom: 4,
        },
        heroVal: {
          fontSize: 28,
          fontWeight: "800",
          color: isLight ? "#047857" : "#34d399",
        },
        heroSub: {
          fontSize: 12,
          color: isLight ? "#065f46" : "#a7f3d0",
          marginTop: 4,
        },
        splitCard: {
          flexDirection: "row",
          gap: 10,
          marginBottom: 16,
        },
        splitBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1f2937",
          padding: 12,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#374151",
        },
        splitBoxLabel: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        splitBoxVal: {
          fontSize: 16,
          fontWeight: "800",
          color: colors.text,
        },
        splitBoxSub: {
          fontSize: 10,
          color: colors.secondary,
          marginTop: 2,
        },
        label: {
          fontSize: 12,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 8,
        },
        chipRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 16,
        },
        chip: {
          flex: 1,
          paddingVertical: 8,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          backgroundColor: isLight ? "#f1f5f9" : "#1f2937",
        },
        chipActive: {
          backgroundColor: isLight ? "#e0f2fe" : "#0369a1",
        },
        chipText: {
          fontSize: 12,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#0284c7" : "#e0f2fe",
          fontWeight: "800",
        },
        warningBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: isLight ? "#fffbeb" : "#78350f",
          padding: 12,
          borderRadius: 12,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fde68a" : "#92400e",
        },
        warningText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#92400e" : "#fef3c7",
          lineHeight: 16,
        },
        closeBtn: {
          backgroundColor: isLight ? "#0f172a" : "#f8fafc",
          paddingVertical: 14,
          borderRadius: 14,
          alignItems: "center",
        },
        closeBtnText: {
          fontSize: 15,
          fontWeight: "700",
          color: isLight ? "#ffffff" : "#0f172a",
        },
      }),
    [colors, isLight]
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.container}>
          <View style={s.handle} />

          <View style={s.headerRow}>
            <View>
              <Text style={s.title}>Sec 44ADA Presumptive Tax</Text>
              <Text style={s.subTitle}>Freelancers, Tech Consultants & Professionals</Text>
            </View>
            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
              }}
            >
              <Ionicons name="close-circle" size={26} color={colors.secondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Hero Payable Tax */}
            <View style={s.heroBox}>
              <Text style={s.heroLabel}>TOTAL ANNUAL INCOME TAX PAYABLE</Text>
              <Text style={s.heroVal}>₹{report.totalTaxPayable.toLocaleString("en-IN")}</Text>
              <Text style={s.heroSub}>
                Effective Tax Rate: {report.effectiveTaxRatePct}% on ₹{(grossReceipts / 100000).toFixed(1)}L Gross Receipts
              </Text>
            </View>

            {/* Presets */}
            <Text style={s.label}>Select Gross Receipts (Up to ₹75L)</Text>
            <View style={s.chipRow}>
              {PRESET_RECEIPTS.map((r) => {
                const isActive = grossReceipts === r;
                return (
                  <Pressable
                    key={r}
                    style={[s.chip, isActive && s.chipActive]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setGrossReceipts(r);
                    }}
                  >
                    <Text style={[s.chipText, isActive && s.chipTextActive]}>
                      ₹{(r / 100000).toFixed(0)} Lakhs
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 50/50 Statutory Split */}
            <View style={s.splitCard}>
              <View style={s.splitBox}>
                <Text style={s.splitBoxLabel}>50% TAXABLE INCOME</Text>
                <Text style={s.splitBoxVal}>
                  ₹{report.presumptiveTaxableIncome.toLocaleString("en-IN")}
                </Text>
                <Text style={s.splitBoxSub}>Subject to tax slabs</Text>
              </View>
              <View style={s.splitBox}>
                <Text style={s.splitBoxLabel}>50% EXPENSE DEDUCTION</Text>
                <Text style={[s.splitBoxVal, { color: isLight ? "#059669" : "#34d399" }]}>
                  ₹{report.allowableBusinessExpensesDeemed.toLocaleString("en-IN")}
                </Text>
                <Text style={s.splitBoxSub}>Zero bills / audit needed</Text>
              </View>
            </View>

            {/* Advance Tax March 15 Warning */}
            <View style={s.warningBanner}>
              <Ionicons name="alarm-outline" size={20} color={isLight ? "#92400e" : "#fef3c7"} />
              <Text style={s.warningText}>
                ⚠️ Advance Tax Requirement: 100% of this tax must be paid before March 15 to avoid 1% monthly penalty interest (₹{report.penalInterestSection234CPerMonthIfDelayed.toLocaleString("en-IN")}/mo) under Section 234C!
              </Text>
            </View>

            <Pressable
              style={s.closeBtn}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
              }}
            >
              <Text style={s.closeBtnText}>Done</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
