import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateRoyaltyDeduction,
  RoyaltyType,
  BookType,
} from "@/lib/section80qqb80rrbRoyaltyRules";

export function Section80qqb80rrbRoyaltyCard() {
  const [royaltyInput, setRoyaltyInput] = useState<string>("350000");
  const [salesValueInput, setSalesValueInput] = useState<string>("2000000");
  const [gtiInput, setGtiInput] = useState<string>("1500000");
  const [royaltyType, setRoyaltyType] = useState<RoyaltyType>("BOOK_AUTHOR_80QQB");
  const [bookType, setBookType] = useState<BookType>("LITERARY_OR_SCIENTIFIC_BOOK");
  const [isLumpSum, setIsLumpSum] = useState<boolean>(false);
  const [hasForm10, setHasForm10] = useState<boolean>(true);

  const actualRoyaltyReceived = parseFloat(royaltyInput) || 0;
  const totalValueOfBooksSold = parseFloat(salesValueInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;

  const result = calculateRoyaltyDeduction({
    royaltyType,
    isResidentIndividual: true,
    actualRoyaltyReceived,
    isLumpSumPayment: isLumpSum,
    bookType,
    totalValueOfBooksSoldDuringFy: totalValueOfBooksSold,
    hasMandatoryForm10Certificate: hasForm10,
    isForeignRoyalty: false,
    isForeignExchangeRemittedWithin6Months: false,
    grossTotalIncome,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 326 • SEC 80QQB / 80RRB</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹3 Lakh Royalty Shelter</Text>
      </View>

      <Text style={styles.title}>Author & Patentee Royalty Deduction</Text>
      <Text style={styles.description}>
        Up to ₹3,00,000 deduction on royalty income for authors of literary/scientific books (80QQB) and patent inventors (80RRB).
        Includes 15% non-lumpsum book sales cap and mandatory Form 10CCD/10CCE validation.
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Royalty Category</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, royaltyType === "BOOK_AUTHOR_80QQB" && styles.typeBtnActive]}
            onPress={() => setRoyaltyType("BOOK_AUTHOR_80QQB")}
          >
            <Text
              style={[
                styles.typeBtnText,
                royaltyType === "BOOK_AUTHOR_80QQB" && styles.typeBtnTextActive,
              ]}
            >
              Book Author (80QQB)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, royaltyType === "PATENT_INVENTOR_80RRB" && styles.typeBtnActive]}
            onPress={() => setRoyaltyType("PATENT_INVENTOR_80RRB")}
          >
            <Text
              style={[
                styles.typeBtnText,
                royaltyType === "PATENT_INVENTOR_80RRB" && styles.typeBtnTextActive,
              ]}
            >
              Patentee (80RRB)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Royalty Received (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={royaltyInput}
            onChangeText={setRoyaltyInput}
            placeholder="350000"
            placeholderTextColor="#64748b"
          />
        </View>

        {royaltyType === "BOOK_AUTHOR_80QQB" && !isLumpSum && (
          <View style={styles.inputCol}>
            <Text style={styles.label}>Book Sales Value (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={salesValueInput}
              onChangeText={setSalesValueInput}
              placeholder="2000000"
              placeholderTextColor="#64748b"
            />
          </View>
        )}
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Lump-Sum Royalty Payment?</Text>
          <Text style={styles.switchSublabel}>If false, 15% book sales cap applies</Text>
        </View>
        <Switch
          value={isLumpSum}
          onValueChange={setIsLumpSum}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Furnished Form 10CCD / 10CCE?</Text>
          <Text style={styles.switchSublabel}>Mandatory statutory certificate</Text>
        </View>
        <Switch
          value={hasForm10}
          onValueChange={setHasForm10}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible
              ? `ELIGIBLE UNDER SECTION ${result.governingSection} (MAX ₹3L)`
              : "ROYALTY DEDUCTION DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Royalty</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Est. Tax Saved</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.taxSavedAt30Percent.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.disqualificationReason ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{result.disqualificationReason}</Text>
          </View>
        ) : null}

        <View style={styles.notesContainer}>
          {result.notes.map((note, idx) => (
            <Text key={idx} style={styles.noteItem}>
              • {note}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.3)",
  },
  tagText: {
    color: "#c084fc",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 18,
    marginBottom: 16,
  },
  typeSelectorRow: {
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  typeBtnActive: {
    borderColor: "#c084fc",
    backgroundColor: "rgba(168, 85, 247, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#c084fc",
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
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: "#f8fafc",
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#334155",
  },
  switchCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#f1f5f9",
  },
  switchSublabel: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  eligibleBg: {
    backgroundColor: "rgba(168, 85, 247, 0.08)",
    borderColor: "rgba(168, 85, 247, 0.3)",
  },
  ineligibleBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  resultHeader: {
    marginBottom: 12,
  },
  resultStatus: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: "#f8fafc",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  warningBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  warningText: {
    color: "#fca5a5",
    fontSize: 12,
    lineHeight: 16,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingTop: 8,
  },
  noteItem: {
    fontSize: 12,
    color: "#cbd5e1",
    lineHeight: 18,
    marginTop: 2,
  },
});
