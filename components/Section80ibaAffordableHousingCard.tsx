import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80ibaDeveloperHoliday,
  CityCategory,
} from "@/lib/section80ibaAffordableHousingDeveloperRules";

export function Section80ibaAffordableHousingCard() {
  const [plotSizeInput, setPlotSizeInput] = useState<string>("1500"); // 1500 sq.m
  const [carpetAreaInput, setCarpetAreaInput] = useState<string>("58"); // 58 sq.m
  const [totalBuiltUpInput, setTotalBuiltUpInput] = useState<string>("10000");
  const [commercialBuiltUpInput, setCommercialBuiltUpInput] = useState<string>("250"); // 2.5%
  const [profitsInput, setProfitsInput] = useState<string>("50000000"); // 5 Cr
  const [cityCategory, setCityCategory] = useState<CityCategory>("METRO_CITIES");
  const [isCompleted5Yrs, setIsCompleted5Yrs] = useState<boolean>(true);

  const plotSizeSquareMetres = parseFloat(plotSizeInput) || 0;
  const maxCarpetAreaOfAnyUnitSquareMetres = parseFloat(carpetAreaInput) || 0;
  const totalBuiltUpAreaSquareMetres = parseFloat(totalBuiltUpInput) || 0;
  const commercialBuiltUpAreaSquareMetres = parseFloat(commercialBuiltUpInput) || 0;
  const projectProfits = parseFloat(profitsInput) || 0;

  const result = calculateSection80ibaDeveloperHoliday({
    cityCategory,
    plotSizeSquareMetres,
    maxCarpetAreaOfAnyUnitSquareMetres,
    totalBuiltUpAreaSquareMetres,
    commercialBuiltUpAreaSquareMetres,
    isCompletedWithin5Years: isCompleted5Yrs,
    projectProfits,
    developerCorporateTaxRatePercent: 25,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 355 • SEC 80-IBA</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% Housing Holiday</Text>
      </View>

      <Text style={styles.title}>Sec 80-IBA Affordable Housing Developer Tax Holiday</Text>
      <Text style={styles.description}>
        100% profit holiday for developers of approved affordable housing projects. Evaluates Metro (plot &gt;= 1,000 sq.m, carpet
        &lt;= 60 sq.m) vs Non-Metro (plot &gt;= 2,000 sq.m, carpet &lt;= 90 sq.m), 3% commercial cap, and 5-year completion clawback.
      </Text>

      {/* City Category Selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, cityCategory === "METRO_CITIES" && styles.tabBtnActive]}
          onPress={() => setCityCategory("METRO_CITIES")}
        >
          <Text style={[styles.tabText, cityCategory === "METRO_CITIES" && styles.tabTextActive]}>
            Metro (60 sq.m / 1,000 sq.m)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, cityCategory === "NON_METRO_CITIES" && styles.tabBtnActive]}
          onPress={() => setCityCategory("NON_METRO_CITIES")}
        >
          <Text style={[styles.tabText, cityCategory === "NON_METRO_CITIES" && styles.tabTextActive]}>
            Non-Metro (90 sq.m / 2,000 sq.m)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Plot Size (Sq. Metres)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={plotSizeInput}
            onChangeText={setPlotSizeInput}
            placeholder="1500"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Max Unit Carpet Area (Sq.m)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={carpetAreaInput}
            onChangeText={setCarpetAreaInput}
            placeholder="58"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Built-Up Area (Sq.m)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={totalBuiltUpInput}
            onChangeText={setTotalBuiltUpInput}
            placeholder="10000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Commercial Area (Sq.m &lt;= 3%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={commercialBuiltUpInput}
            onChangeText={setCommercialBuiltUpInput}
            placeholder="250"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Project Net Profits (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={profitsInput}
          onChangeText={setProfitsInput}
          placeholder="50000000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Completed Within 5 Years (Completion Certificate)</Text>
        <Switch
          value={isCompleted5Yrs}
          onValueChange={setIsCompleted5Yrs}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={isCompleted5Yrs ? "#34D399" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>100% Tax-Free Profits</Text>
          <Text style={styles.kpiValueGreen}>₹{result.deduction100PercentAllowed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Under Section 80-IBA</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Corporate Tax Saved</Text>
          <Text style={styles.kpiValueGreen}>₹{result.taxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>At 25% Tax Rate</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Commercial Area Pct</Text>
          <Text style={result.isCommercialAreaCompliant ? styles.kpiValueGreen : styles.kpiValueRed}>
            {result.commercialAreaPercentage}%
          </Text>
          <Text style={styles.kpiSub}>Statutory Cap: &lt;= 3.0%</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Clawback Risk</Text>
          <Text style={result.isDeemedTaxClawbackTriggered ? styles.kpiValueRed : styles.kpiValueGreen}>
            {result.isDeemedTaxClawbackTriggered ? "CLAWBACK TRIGGERED" : "ZERO CLAWBACK"}
          </Text>
          <Text style={styles.kpiSub}>5-Year Completion Sentinel</Text>
        </View>
      </View>

      {result.disqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.disqualificationReason}</Text>
        </View>
      ) : null}

      <View style={styles.notesSection}>
        {result.notes.map((note: string, index: number) => (
          <Text key={index} style={styles.noteLine}>
            • {note}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  tagText: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#FAFAFA",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#10B981",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  singleInputRow: {
    marginBottom: 12,
  },
  label: {
    color: "#D4D4D8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#27272A",
    borderRadius: 8,
    color: "#FAFAFA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleLabel: {
    color: "#E4E4E7",
    fontSize: 13,
    fontWeight: "500",
  },
  kpiContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 6,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  kpiValue: {
    color: "#FAFAFA",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueRed: {
    color: "#F87171",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  alertBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  alertText: {
    color: "#F87171",
    fontSize: 12,
    lineHeight: 16,
  },
  notesSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#27272A",
  },
  noteLine: {
    color: "#9CA3AF",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
});
