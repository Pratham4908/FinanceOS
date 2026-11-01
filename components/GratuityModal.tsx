import React, { useState, useMemo } from "react";
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateGratuity } from "@/lib/gratuityCalculator";
import * as Haptics from "expo-haptics";

interface GratuityModalProps {
  visible: boolean;
  onClose: () => void;
  initialBasicSalary?: number;
}

const TENURE_OPTIONS = [5, 8, 12, 20];

export function GratuityModal({
  visible,
  onClose,
  initialBasicSalary = 75000,
}: GratuityModalProps) {
  const { colors, isLight } = useTheme();
  const [basic, setBasic] = useState<number>(initialBasicSalary);
  const [tenureYears, setTenureYears] = useState<number>(8);

  const report = useMemo(() => {
    return calculateGratuity({
      monthlyBasicPlusDa: basic,
      completedYears: tenureYears,
      extraMonths: 0,
    });
  }, [basic, tenureYears]);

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
          backgroundColor: isLight ? "#eff6ff" : "#172554",
          borderRadius: 16,
          padding: 16,
          alignItems: "center",
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#bfdbfe" : "#1e40af",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#1d4ed8" : "#93c5fd",
          marginBottom: 4,
        },
        heroVal: {
          fontSize: 28,
          fontWeight: "800",
          color: isLight ? "#1e40af" : "#60a5fa",
        },
        heroSub: {
          fontSize: 12,
          color: isLight ? "#1e40af" : "#bfdbfe",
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
          fontSize: 15,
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
          backgroundColor: isLight ? "#dbeafe" : "#1e40af",
        },
        chipText: {
          fontSize: 12,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#1d4ed8" : "#ffffff",
          fontWeight: "800",
        },
        formulaBox: {
          backgroundColor: isLight ? "#f8fafc" : "#1e293b",
          padding: 12,
          borderRadius: 12,
          marginBottom: 16,
        },
        formulaTitle: {
          fontSize: 11,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 4,
        },
        formulaText: {
          fontSize: 12,
          color: colors.text,
          fontWeight: "600",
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
              <Text style={s.title}>Gratuity Separation Benefit</Text>
              <Text style={s.subTitle}>Payment of Gratuity Act, 1972</Text>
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
            {/* Hero Gratuity */}
            <View style={s.heroBox}>
              <Text style={s.heroLabel}>ESTIMATED GRATUITY PAYOUT</Text>
              <Text style={s.heroVal}>₹{report.totalGratuityPayable.toLocaleString("en-IN")}</Text>
              <Text style={s.heroSub}>
                100% Tax-Free under Sec 10(10) (Cap: ₹20,00,000)
              </Text>
            </View>

            {/* Tenure Chips */}
            <Text style={s.label}>Service Tenure (Years)</Text>
            <View style={s.chipRow}>
              {TENURE_OPTIONS.map((yrs) => {
                const isActive = tenureYears === yrs;
                return (
                  <Pressable
                    key={yrs}
                    style={[s.chip, isActive && s.chipActive]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setTenureYears(yrs);
                    }}
                  >
                    <Text style={[s.chipText, isActive && s.chipTextActive]}>
                      {yrs} Years
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Basic Salary Presets */}
            <Text style={s.label}>Monthly Basic Pay + DA</Text>
            <View style={s.chipRow}>
              {[50000, 75000, 100000, 150000].map((b) => {
                const isActive = basic === b;
                return (
                  <Pressable
                    key={b}
                    style={[s.chip, isActive && s.chipActive]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setBasic(b);
                    }}
                  >
                    <Text style={[s.chipText, isActive && s.chipTextActive]}>
                      ₹{(b / 1000).toFixed(0)}k
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Split Breakdown */}
            <View style={s.splitCard}>
              <View style={s.splitBox}>
                <Text style={s.splitBoxLabel}>TAX-EXEMPT AMOUNT</Text>
                <Text style={[s.splitBoxVal, { color: isLight ? "#059669" : "#34d399" }]}>
                  ₹{report.taxFreeGratuityAmount.toLocaleString("en-IN")}
                </Text>
                <Text style={s.splitBoxSub}>Exempt under 10(10)</Text>
              </View>
              <View style={s.splitBox}>
                <Text style={s.splitBoxLabel}>TAXABLE PORTION</Text>
                <Text style={s.splitBoxVal}>
                  ₹{report.taxableGratuityAmount.toLocaleString("en-IN")}
                </Text>
                <Text style={s.splitBoxSub}>Exceeding ₹20L cap</Text>
              </View>
            </View>

            {/* Formula Breakdown */}
            <View style={s.formulaBox}>
              <Text style={s.formulaTitle}>Statutory Act Formula</Text>
              <Text style={s.formulaText}>{report.formulaDescription}</Text>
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
