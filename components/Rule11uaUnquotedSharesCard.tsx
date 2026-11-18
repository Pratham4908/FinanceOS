import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateRule11uaAndAntiAbuse } from "@/lib/rule11uaUnquotedSharesRules";

export function Rule11uaUnquotedSharesCard() {
  const [assetsAInput, setAssetsAInput] = useState<string>("50000000"); // 5 Cr
  const [jewelleryBInput, setJewelleryBInput] = useState<string>("0");
  const [securitiesCInput, setSecuritiesCInput] = useState<string>("10000000"); // 1 Cr
  const [realEstateDInput, setRealEstateDInput] = useState<string>("40000000"); // 4 Cr
  const [liabilitiesLInput, setLiabilitiesLInput] = useState<string>("20000000"); // 2 Cr
  const [totalPeInput, setTotalPeInput] = useState<string>("1000000"); // 1 Lakh shares @ 10
  const [faceValuePvInput, setFaceValuePvInput] = useState<string>("10");
  const [sharesTransferredInput, setSharesTransferredInput] = useState<string>("5000");
  const [agreedPriceInput, setAgreedPriceInput] = useState<string>("450");
  const [sellerCostInput, setSellerCostInput] = useState<string>("100");
  const [isLtcg, setIsLtcg] = useState<boolean>(true);

  const bookValueOfOtherAssetsA = parseFloat(assetsAInput) || 0;
  const marketValueOfJewelleryB = parseFloat(jewelleryBInput) || 0;
  const fairValueOfSecuritiesC = parseFloat(securitiesCInput) || 0;
  const stampDutyValueOfRealEstateD = parseFloat(realEstateDInput) || 0;
  const bookValueOfLiabilitiesL = parseFloat(liabilitiesLInput) || 0;
  const totalPaidUpEquityCapitalPE = parseFloat(totalPeInput) || 1;
  const paidUpValueOfOneSharePV = parseFloat(faceValuePvInput) || 10;
  const numberOfSharesTransferred = parseInt(sharesTransferredInput, 10) || 1;
  const actualAgreedPricePerShare = parseFloat(agreedPriceInput) || 0;
  const sellerOriginalCostOfAcquisition = parseFloat(sellerCostInput) || 0;

  const result = calculateRule11uaAndAntiAbuse({
    bookValueOfOtherAssetsA,
    marketValueOfJewelleryB,
    fairValueOfSecuritiesC,
    stampDutyValueOfRealEstateD,
    bookValueOfLiabilitiesL,
    totalPaidUpEquityCapitalPE,
    paidUpValueOfOneSharePV,
    numberOfSharesTransferred,
    actualAgreedPricePerShare,
    sellerOriginalCostOfAcquisition,
    isLongTermCapitalAsset: isLtcg,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 342 • RULE 11UA / SEC 50CA</Text>
        </View>
        <Text style={styles.headerSubtitle}>Unquoted Share Anti-Abuse</Text>
      </View>

      <Text style={styles.title}>Rule 11UA Fair Market Value & Anti-Abuse Sentinel</Text>
      <Text style={styles.description}>
        Mandatory statutory asset-breakup formula under Rule 11UA for unquoted equity shares. Deemed consideration under Section 50CA
        for seller capital gains and deemed "Other Sources" taxable gift under Section 56(2)(x) for buyer.
      </Text>

      {/* Balance Sheet Breakdown Grid */}
      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Book Assets (A) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={assetsAInput}
            onChangeText={setAssetsAInput}
            placeholder="50000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Real Estate SDV (D) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={realEstateDInput}
            onChangeText={setRealEstateDInput}
            placeholder="40000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Book Liabilities (L) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={liabilitiesLInput}
            onChangeText={setLiabilitiesLInput}
            placeholder="20000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Equity Capital (PE) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={totalPeInput}
            onChangeText={setTotalPeInput}
            placeholder="1000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Shares Transferred</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={sharesTransferredInput}
            onChangeText={setSharesTransferredInput}
            placeholder="5000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Agreed Price / Share (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={agreedPriceInput}
            onChangeText={setAgreedPriceInput}
            placeholder="450"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Seller Cost / Share (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={sellerCostInput}
            onChangeText={setSellerCostInput}
            placeholder="100"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Face Value / Share (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={faceValuePvInput}
            onChangeText={setFaceValuePvInput}
            placeholder="10"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Long-Term Capital Asset (&gt; 24 Months)</Text>
          <Switch
            value={isLtcg}
            onValueChange={setIsLtcg}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isLtcg ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Rule 11UA FMV / Share</Text>
          <Text style={styles.kpiValueGreen}>₹{result.rule11uaFmvPerShare.toFixed(2)}</Text>
          <Text style={styles.kpiSub}>Statutory Benchmark</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total FMV Benchmark</Text>
          <Text style={styles.kpiValue}>₹{result.totalRule11uaFmv.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Actual: ₹{result.totalActualConsideration.toLocaleString("en-IN")}</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Seller Deemed Sale (Sec 50CA)</Text>
          <Text style={result.isSection50CaTriggeredForSeller ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.deemedSaleConsiderationForSeller.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isSection50CaTriggeredForSeller ? "Deemed FMV Overridden" : "Actual Price Accepted"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Buyer Deemed Income 56(2)(x)</Text>
          <Text style={result.isSection56_2_x_TriggeredForBuyer ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.buyerDeemedIncomeUnderOtherSources.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isSection56_2_x_TriggeredForBuyer ? "Taxed in Buyer's Hands" : "No Section 56(2)(x) Tax"}
          </Text>
        </View>
      </View>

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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#FBBF24",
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
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
