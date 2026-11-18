import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80jjaaDeduction,
  IndustrySector,
} from "@/lib/section80jjaaEmploymentRules";

export function Section80jjaaEmploymentCard() {
  const [employeeCountInput, setEmployeeCountInput] = useState<string>("10");
  const [avgSalaryInput, setAvgSalaryInput] = useState<string>("22000");
  const [daysEmployedInput, setDaysEmployedInput] = useState<string>("260");
  const [taxRateInput, setTaxRateInput] = useState<string>("25");
  const [sector, setSector] = useState<IndustrySector>("GENERAL_MANUFACTURING_OR_SERVICES");
  const [isAuditEntity, setIsAuditEntity] = useState<boolean>(true);
  const [isNetIncrease, setIsNetIncrease] = useState<boolean>(true);
  const [hasForm10Da, setHasForm10Da] = useState<boolean>(true);

  const empCount = parseInt(employeeCountInput, 10) || 10;
  const avgMonthly = parseFloat(avgSalaryInput) || 0;
  const daysEmployed = parseInt(daysEmployedInput, 10) || 260;
  const taxRate = (parseFloat(taxRateInput) || 25) / 100;

  // Construct batch of employees matching inputs
  const employees = Array.from({ length: empCount }, (_, i) => ({
    employeeId: `EMP-${i + 1}`,
    monthlyEmoluments: avgMonthly,
    daysEmployedInFy: daysEmployed,
    participatesInEpf: true,
    isGovernmentPaidEps: false,
  }));

  const result = calculateSection80jjaaDeduction({
    isSubjectToSection44AbAudit: isAuditEntity,
    industrySector: sector,
    hasNetWorkforceIncreaseOverPrecedingYear: isNetIncrease,
    hasFurnishedForm10DaAudit: hasForm10Da,
    newEmployees: employees,
    corporateTaxRate: taxRate,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 341 • SEC 80JJAA</Text>
        </View>
        <Text style={styles.headerSubtitle}>30% New Job Incentive</Text>
      </View>

      <Text style={styles.title}>Sec 80JJAA New Employment Generation Incentive</Text>
      <Text style={styles.description}>
        Extra 30% statutory deduction per year for 3 consecutive assessment years (Total 90% cumulative deduction) on emoluments
        paid to new qualifying regular employees earning up to ₹25,000/month with EPF participation.
      </Text>

      {/* Sector Selection */}
      <View style={styles.sectorRow}>
        <TouchableOpacity
          style={[styles.sectorBtn, sector === "GENERAL_MANUFACTURING_OR_SERVICES" && styles.sectorBtnActive]}
          onPress={() => setSector("GENERAL_MANUFACTURING_OR_SERVICES")}
        >
          <Text style={[styles.sectorText, sector === "GENERAL_MANUFACTURING_OR_SERVICES" && styles.sectorTextActive]}>
            General Mfg / Services (240 Days)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sectorBtn, sector === "APPAREL_FOOTWEAR_LEATHER" && styles.sectorBtnActive]}
          onPress={() => setSector("APPAREL_FOOTWEAR_LEATHER")}
        >
          <Text style={[styles.sectorText, sector === "APPAREL_FOOTWEAR_LEATHER" && styles.sectorTextActive]}>
            Apparel/Footwear (150 Days)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>New Employees Count</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={employeeCountInput}
            onChangeText={setEmployeeCountInput}
            placeholder="10"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Avg Monthly Salary (&lt;= ₹25k)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={avgSalaryInput}
            onChangeText={setAvgSalaryInput}
            placeholder="22000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Days Employed in FY</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={daysEmployedInput}
            onChangeText={setDaysEmployedInput}
            placeholder="260"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Corporate Tax Rate (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={taxRateInput}
            onChangeText={setTaxRateInput}
            placeholder="25"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Sec 44AB Tax Audit</Text>
          <Switch
            value={isAuditEntity}
            onValueChange={setIsAuditEntity}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isAuditEntity ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Net Workforce Increase</Text>
          <Switch
            value={isNetIncrease}
            onValueChange={setIsNetIncrease}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isNetIncrease ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Furnished Form 10DA CA Audit Report</Text>
        <Switch
          value={hasForm10Da}
          onValueChange={setHasForm10Da}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={hasForm10Da ? "#34D399" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Annual Deduction (30%)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.deductionPerYear30Percent.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Claimable each year</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total 3-Yr Deduction (90%)</Text>
          <Text style={styles.kpiValue}>₹{result.total3YearCumulativeDeduction90Percent.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Over 3 consecutive AYs</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Qualifying Employees</Text>
          <Text style={styles.kpiValue}>
            {result.qualifyingEmployeesCount} of {result.totalNewEmployeesEvaluated}
          </Text>
          <Text style={styles.kpiSub}>
            {result.disqualifiedEmployeesCount > 0
              ? `${result.disqualifiedEmployeesCount} Disqualified`
              : "100% Eligible"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Cumulative Tax Savings</Text>
          <Text style={styles.kpiValueGreen}>₹{result.threeYearTotalTaxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>At {(taxRate * 100).toFixed(0)}% Tax Bracket</Text>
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
  sectorRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  sectorBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  sectorBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  sectorText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  sectorTextActive: {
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
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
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
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
