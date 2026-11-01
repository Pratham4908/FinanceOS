import React, { useState, useMemo } from "react";
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateEducationCorpus } from "@/lib/educationInflationProjector";
import * as Haptics from "expo-haptics";

interface EducationGoalModalProps {
  visible: boolean;
  onClose: () => void;
}

const YEARS_PRESETS = [5, 8, 10, 15];

export function EducationGoalModal({ visible, onClose }: EducationGoalModalProps) {
  const { colors, isLight } = useTheme();
  const [currentCost, setCurrentCost] = useState<number>(3500000);
  const [years, setYears] = useState<number>(10);
  const [isAbroad, setIsAbroad] = useState<boolean>(true);

  const report = useMemo(
    () =>
      calculateEducationCorpus({
        currentTuitionCostInr: currentCost,
        yearsUntilAdmission: years,
        destination: isAbroad ? "study_abroad_usa_uk" : "domestic_india",
      }),
    [currentCost, years, isAbroad]
  );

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
        destRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 14,
        },
        destBtn: {
          flex: 1,
          paddingVertical: 8,
          alignItems: "center",
          borderRadius: 10,
          backgroundColor: isLight ? "#f1f5f9" : "#1f2937",
        },
        destBtnActive: {
          backgroundColor: isLight ? "#e0e7ff" : "#3730a3",
        },
        destText: {
          fontSize: 12,
          fontWeight: "600",
          color: colors.secondary,
        },
        destTextActive: {
          color: isLight ? "#4338ca" : "#c7d2fe",
          fontWeight: "800",
        },
        heroBox: {
          backgroundColor: isLight ? "#eef2ff" : "#1e1b4b",
          borderRadius: 16,
          padding: 16,
          alignItems: "center",
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#c7d2fe" : "#312e81",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#4338ca" : "#a5b4fc",
          marginBottom: 4,
        },
        heroVal: {
          fontSize: 26,
          fontWeight: "800",
          color: isLight ? "#312e81" : "#c7d2fe",
        },
        heroSub: {
          fontSize: 12,
          color: isLight ? "#4338ca" : "#a5b4fc",
          marginTop: 4,
        },
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 16,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1f2937",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#374151",
        },
        statBoxLabel: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        statBoxVal: {
          fontSize: 14,
          fontWeight: "800",
          color: colors.text,
        },
        label: {
          fontSize: 12,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 8,
        },
        chipRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 16,
        },
        chip: {
          flex: 1,
          paddingVertical: 7,
          alignItems: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1f2937",
        },
        chipActive: {
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#4338ca" : "#c7d2fe",
          fontWeight: "800",
        },
        warningBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: isLight ? "#fef2f2" : "#450a0a",
          padding: 12,
          borderRadius: 12,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fecaca" : "#7f1d1d",
        },
        warningText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#991b1b" : "#fca5a5",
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
              <Text style={s.title}>College Inflation Projector</Text>
              <Text style={s.subTitle}>Domestic vs Study Abroad Double Inflation</Text>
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
            {/* Destination Toggle */}
            <View style={s.destRow}>
              <Pressable
                style={[s.destBtn, !isAbroad && s.destBtnActive]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setIsAbroad(false);
                }}
              >
                <Text style={[s.destText, !isAbroad && s.destTextActive]}>
                  🇮🇳 Domestic India (10% infl)
                </Text>
              </Pressable>
              <Pressable
                style={[s.destBtn, isAbroad && s.destBtnActive]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setIsAbroad(true);
                }}
              >
                <Text style={[s.destText, isAbroad && s.destTextActive]}>
                  ✈️ USA / UK / Abroad (11.5%)
                </Text>
              </Pressable>
            </View>

            {/* Hero Monthly SIP Required */}
            <View style={s.heroBox}>
              <Text style={s.heroLabel}>MONTHLY SIP REQUIRED (12% CAGR)</Text>
              <Text style={s.heroVal}>₹{report.monthlySipRequiredInr.toLocaleString("en-IN")}/mo</Text>
              <Text style={s.heroSub}>
                Future Corpus: ₹{report.futureRequiredCorpusInr.toLocaleString("en-IN")} in {years} years ({report.costInflationMultiplier}x inflation)
              </Text>
            </View>

            {/* Years to College */}
            <Text style={s.label}>Years Until College Admission</Text>
            <View style={s.chipRow}>
              {YEARS_PRESETS.map((yr) => {
                const isActive = years === yr;
                return (
                  <Pressable
                    key={yr}
                    style={[s.chip, isActive && s.chipActive]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setYears(yr);
                    }}
                  >
                    <Text style={[s.chipText, isActive && s.chipTextActive]}>{yr} Years</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Current Cost Presets */}
            <Text style={s.label}>Current Degree Cost in Today's Money</Text>
            <View style={s.chipRow}>
              {[2000000, 3500000, 5000000, 8000000].map((c) => {
                const isActive = currentCost === c;
                return (
                  <Pressable
                    key={c}
                    style={[s.chip, isActive && s.chipActive]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setCurrentCost(c);
                    }}
                  >
                    <Text style={[s.chipText, isActive && s.chipTextActive]}>
                      ₹{(c / 100000).toFixed(0)} Lakhs
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Stats Grid */}
            <View style={s.statsRow}>
              <View style={s.statBox}>
                <Text style={s.statBoxLabel}>Self-Invested</Text>
                <Text style={s.statBoxVal}>₹{(report.totalSelfInvestedInr / 100000).toFixed(1)}L</Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statBoxLabel}>Compounded Gains</Text>
                <Text style={[s.statBoxVal, { color: isLight ? "#059669" : "#34d399" }]}>
                  ₹{(report.compoundedWealthGeneratedInr / 100000).toFixed(1)}L
                </Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statBoxLabel}>Future Corpus</Text>
                <Text style={s.statBoxVal}>₹{(report.futureRequiredCorpusInr / 100000).toFixed(1)}L</Text>
              </View>
            </View>

            {/* Loan Alternative Trap Warning */}
            <View style={s.warningBanner}>
              <Ionicons name="warning" size={20} color={isLight ? "#991b1b" : "#fca5a5"} />
              <Text style={s.warningText}>
                ⚠️ Taking an 11% Education Loan later will cost ₹{(report.educationLoanAlternativeCostInr.interestPaidAt11Pct / 100000).toFixed(1)} Lakhs in interest alone! Starting a ₹{(report.monthlySipRequiredInr / 1000).toFixed(0)}k/mo SIP avoids this debt completely.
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

