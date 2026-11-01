import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { Holding } from "../lib/store";
import {
  evaluateTaxLossHarvesting,
  PortfolioHolding,
  LTCG_EXEMPTION_LIMIT,
} from "../lib/taxLossHarvesting";

interface TaxLossHarvestingModalProps {
  visible: boolean;
  onClose: () => void;
  holdings?: Holding[];
}

export const TaxLossHarvestingModal: React.FC<TaxLossHarvestingModalProps> = ({
  visible,
  onClose,
  holdings = [],
}) => {
  const [selectedCandidates, setSelectedCandidates] = useState<Record<string, boolean>>({});

  const portfolioHoldings: PortfolioHolding[] = useMemo(() => {
    if (holdings && holdings.length > 0) {
      return holdings.map((h, idx) => ({
        id: h.id || `h-${idx}`,
        symbol: h.symbol || h.name.slice(0, 4).toUpperCase(),
        name: h.name,
        quantity: h.quantity || 1,
        buyPrice: h.averageCost || h.currentPrice,
        currentPrice: h.currentPrice,
        purchaseDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
        assetType: "equity" as const,
      }));
    }

    // Default sample holdings for demonstration
    return [
      {
        id: "demo-hdfc",
        symbol: "HDFCBANK",
        name: "HDFC Bank Ltd",
        quantity: 40,
        buyPrice: 1720,
        currentPrice: 1540,
        purchaseDate: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000).toISOString(), // LTCG (12.5%)
        assetType: "equity",
      },
      {
        id: "demo-paytm",
        symbol: "PAYTM",
        name: "One97 Communications",
        quantity: 80,
        buyPrice: 850,
        currentPrice: 620,
        purchaseDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(), // STCG (20%)
        assetType: "equity",
      },
      {
        id: "demo-infy",
        symbol: "INFY",
        name: "Infosys Ltd",
        quantity: 25,
        buyPrice: 1450,
        currentPrice: 1850,
        purchaseDate: new Date(Date.now() - 300 * 24 * 60 * 60 * 1000).toISOString(),
        assetType: "equity",
      },
    ] as PortfolioHolding[];
  }, [holdings]);

  const report = useMemo(
    () => evaluateTaxLossHarvesting(portfolioHoldings),
    [portfolioHoldings]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const toggleSelectCandidate = (id: string) => {
    triggerHaptic();
    setSelectedCandidates((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="shield-half" size={20} color="#06B6D4" />
              </View>
              <View>
                <Text style={styles.title}>TAX-LOSS HARVESTING ENGINE</Text>
                <Text style={styles.subtitle}>FY 2024-25 Budget Shield</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                triggerHaptic();
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Hero Tax Savings Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>ESTIMATED TAX SHIELD AVAILABLE</Text>
                <View style={styles.budgetBadge}>
                  <Text style={styles.budgetBadgeText}>Budget '24 Rates</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                ₹{report.estimatedTaxSavings.toLocaleString("en-IN")}
              </Text>

              <Text style={styles.heroDesc}>
                Total harvestable loss of ₹{report.totalHarvestableLoss.toLocaleString("en-IN")} across {report.candidates.length} positions.
              </Text>
            </View>

            {/* LTCG 112A Exemption Tracker */}
            <View style={styles.exemptionCard}>
              <View style={styles.exemptionHeader}>
                <Text style={styles.exemptionTitle}>SEC 112A LTCG TAX-FREE BUFFER</Text>
                <Text style={styles.exemptionAmount}>
                  ₹{report.ltcgExemptionRemaining.toLocaleString("en-IN")} / ₹{LTCG_EXEMPTION_LIMIT.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.exemptionBar}>
                <View
                  style={[
                    styles.exemptionFill,
                    {
                      width: `${Math.min(
                        100,
                        (report.ltcgExemptionRemaining / LTCG_EXEMPTION_LIMIT) * 100
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.exemptionTip}>
                First ₹1.25 Lakh of long-term capital gains every financial year is 100% tax-exempt.
              </Text>
            </View>

            {/* Harvest Candidates List */}
            <Text style={styles.sectionTitle}>POSITIONS ELIGIBLE FOR HARVESTING</Text>
            <View style={styles.candidatesList}>
              {report.candidates.map((c) => {
                const isSelected = !!selectedCandidates[c.holding.id];
                return (
                  <Pressable
                    key={c.holding.id}
                    onPress={() => toggleSelectCandidate(c.holding.id)}
                    style={[
                      styles.candidateCard,
                      isSelected && styles.candidateCardSelected,
                    ]}
                  >
                    <View style={styles.candidateTop}>
                      <View style={styles.candidateSymbolCol}>
                        <Text style={styles.symbolText}>{c.holding.symbol}</Text>
                        <Text style={styles.nameText} numberOfLines={1}>
                          {c.holding.name} ({c.holding.quantity} qty)
                        </Text>
                      </View>

                      <View style={styles.candidateTaxCol}>
                        <Text style={styles.taxSavingsText}>
                          Saves ₹{c.estimatedTaxSavings.toLocaleString("en-IN")}
                        </Text>
                        <View
                          style={[
                            styles.termTag,
                            c.isLongTerm ? styles.ltcgTag : styles.stcgTag,
                          ]}
                        >
                          <Text
                            style={[
                              styles.termTagText,
                              c.isLongTerm ? styles.ltcgTagText : styles.stcgTagText,
                            ]}
                          >
                            {c.isLongTerm ? "LTCG @ 12.5%" : "STCG @ 20%"}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.candidateBottom}>
                      <Text style={styles.lossAmount}>
                        Unrealized Loss: ₹{Math.abs(c.unrealizedGainLoss).toLocaleString("en-IN")}
                      </Text>
                      <View style={styles.checkboxRow}>
                        <Ionicons
                          name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                          size={18}
                          color={isSelected ? "#06B6D4" : "#64748B"}
                        />
                        <Text style={styles.checkboxText}>
                          {isSelected ? "Marked to Harvest" : "Include"}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Wash Sale Advice */}
            <View style={styles.adviceBox}>
              <Ionicons name="swap-horizontal" size={16} color="#06B6D4" />
              <Text style={styles.adviceText}>
                Smart Rebalancing: Reinvest proceeds into equivalent Nifty 50 or broad market ETFs immediately to maintain zero market drag while booking the tax loss.
              </Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0B1120",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 28,
    maxHeight: "88%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  scrollArea: {
    marginBottom: 10,
  },
  heroBanner: {
    backgroundColor: "rgba(6, 182, 212, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.3)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  heroLabel: {
    fontSize: 11,
    color: "#06B6D4",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  budgetBadge: {
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  budgetBadgeText: {
    color: "#06B6D4",
    fontSize: 10,
    fontWeight: "700",
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  heroDesc: {
    fontSize: 11,
    color: "#94A3B8",
  },
  exemptionCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  exemptionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  exemptionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  exemptionAmount: {
    fontSize: 11,
    fontWeight: "700",
    color: "#10B981",
  },
  exemptionBar: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  exemptionFill: {
    height: "100%",
    backgroundColor: "#10B981",
    borderRadius: 3,
  },
  exemptionTip: {
    fontSize: 10,
    color: "#64748B",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  candidatesList: {
    gap: 10,
    marginBottom: 16,
  },
  candidateCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 12,
  },
  candidateCardSelected: {
    borderColor: "#06B6D4",
    backgroundColor: "rgba(6, 182, 212, 0.06)",
  },
  candidateTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  candidateSymbolCol: {
    flex: 1,
  },
  symbolText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  nameText: {
    fontSize: 11,
    color: "#94A3B8",
  },
  candidateTaxCol: {
    alignItems: "flex-end",
  },
  taxSavingsText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#10B981",
    marginBottom: 2,
  },
  termTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stcgTag: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
  },
  ltcgTag: {
    backgroundColor: "rgba(59, 130, 246, 0.15)",
  },
  termTagText: {
    fontSize: 9,
    fontWeight: "800",
  },
  stcgTagText: {
    color: "#F59E0B",
  },
  ltcgTagText: {
    color: "#60A5FA",
  },
  candidateBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.05)",
    paddingTop: 8,
  },
  lossAmount: {
    fontSize: 11,
    color: "#EF4444",
    fontWeight: "700",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  checkboxText: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
  },
  adviceBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(6, 182, 212, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.18)",
    borderRadius: 12,
    padding: 12,
  },
  adviceText: {
    flex: 1,
    fontSize: 11,
    color: "#A5F3FC",
    lineHeight: 16,
  },
});
