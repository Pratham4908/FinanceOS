import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { RecurringRule } from "../lib/store";
import { Transaction } from "../lib/types";
import {
  auditVampireDrains,
  VampireDrainItem,
} from "../lib/vampireDrainDetector";

interface VampireDrainDetectorCardProps {
  recurring?: RecurringRule[];
  transactions?: Transaction[];
}

export const VampireDrainDetectorCard: React.FC<VampireDrainDetectorCardProps> = ({
  recurring = [],
  transactions = [],
}) => {
  const [selectedDrain, setSelectedDrain] = useState<VampireDrainItem | null>(null);

  // If no recurring logged yet, provide sample drains so user sees the utility immediately
  const sampleRecurring: RecurringRule[] = useMemo(() => {
    if (recurring && recurring.length > 0) return recurring;
    return [
      {
        id: "sample-netflix",
        name: "Netflix Premium",
        accountId: "a1",
        amount: 649,
        category: "Entertainment",
        frequency: "monthly",
        type: "expense",
        nextRun: new Date().toISOString(),
        active: true,
      },
      {
        id: "sample-icloud",
        name: "Apple iCloud 200GB",
        accountId: "a1",
        amount: 219,
        category: "Cloud Services",
        frequency: "monthly",
        type: "expense",
        nextRun: new Date().toISOString(),
        active: true,
      },
      {
        id: "sample-hotstar",
        name: "Disney+ Hotstar Super",
        accountId: "a1",
        amount: 899,
        category: "Entertainment",
        frequency: "yearly",
        type: "expense",
        nextRun: new Date().toISOString(),
        active: true,
      },
    ];
  }, [recurring]);

  const report = useMemo(
    () => auditVampireDrains(sampleRecurring, transactions),
    [sampleRecurring, transactions]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="skull" size={18} color="#EF4444" />
          </View>
          <View>
            <Text style={styles.title}>VAMPIRE DRAIN & RECURRING LEAK SENTINEL</Text>
            <Text style={styles.subtitle}>Micro-subscription & Ghost Debits</Text>
          </View>
        </View>

        <View style={styles.badge}>
          <Ionicons name="alert-circle" size={11} color="#EF4444" />
          <Text style={styles.badgeText}>{report.drains.length} Leaks</Text>
        </View>
      </View>

      {/* Hero 10-Year Opportunity Cost Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTextCol}>
          <Text style={styles.heroSmall}>10-YEAR COMPOUNDING WEALTH DESTROYED</Text>
          <Text style={styles.heroAmount}>
            ₹{report.tenYearWealthLost.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.heroDesc}>
            Current vampire debits bleed ₹{report.totalMonthlyDrain.toLocaleString("en-IN")}/mo (₹{report.annualDrain.toLocaleString("en-IN")}/yr). If redirected into Nifty 50 @ 12%, this creates massive wealth.
          </Text>
        </View>
      </View>

      {/* Drains List */}
      <View style={styles.drainsList}>
        {report.drains.map((drain) => (
          <Pressable
            key={drain.id}
            onPress={() => {
              triggerHaptic();
              setSelectedDrain(drain);
            }}
            style={styles.drainRow}
          >
            <View style={styles.drainLeft}>
              <View
                style={[
                  styles.drainBullet,
                  {
                    backgroundColor:
                      drain.severity === "high"
                        ? "#EF4444"
                        : drain.severity === "medium"
                        ? "#F59E0B"
                        : "#64748B",
                  },
                ]}
              />
              <View>
                <Text style={styles.drainName}>{drain.name}</Text>
                <Text style={styles.drainSub}>
                  ₹{drain.monthlyAmount}/mo • {drain.category}
                </Text>
              </View>
            </View>

            <View style={styles.drainRight}>
              <Text style={styles.oppCostText}>
                Bleeds ₹{(drain.tenYearOpportunityCost / 1000).toFixed(0)}k/10y
              </Text>
              <View style={styles.killBtn}>
                <Text style={styles.killBtnText}>Audit</Text>
                <Ionicons name="chevron-forward" size={10} color="#EF4444" />
              </View>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Cancellation Guide Modal */}
      {selectedDrain && (
        <Modal
          visible={!!selectedDrain}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedDrain(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedDrain.name}</Text>
                <Pressable
                  onPress={() => setSelectedDrain(null)}
                  style={styles.modalClose}
                >
                  <Ionicons name="close" size={18} color="#94A3B8" />
                </Pressable>
              </View>

              <Text style={styles.modalCost}>
                ₹{selectedDrain.monthlyAmount}/month (₹{selectedDrain.monthlyAmount * 12}/year)
              </Text>

              <View style={styles.guideBox}>
                <Ionicons name="cut" size={16} color="#EF4444" />
                <Text style={styles.guideText}>{selectedDrain.cancelGuide}</Text>
              </View>

              <Pressable
                style={styles.confirmBtn}
                onPress={() => {
                  triggerHaptic();
                  setSelectedDrain(null);
                }}
              >
                <Text style={styles.confirmBtnText}>Done</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 10,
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
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderColor: "rgba(239, 68, 68, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: "#EF4444",
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  heroTextCol: {
    gap: 4,
  },
  heroSmall: {
    fontSize: 9,
    color: "#EF4444",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  heroAmount: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  heroDesc: {
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 16,
  },
  drainsList: {
    gap: 8,
  },
  drainRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
  },
  drainLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  drainBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  drainName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  drainSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  drainRight: {
    alignItems: "flex-end",
  },
  oppCostText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#EF4444",
    marginBottom: 2,
  },
  killBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  killBtnText: {
    fontSize: 10,
    color: "#EF4444",
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  modalClose: {
    padding: 4,
  },
  modalCost: {
    fontSize: 13,
    color: "#EF4444",
    fontWeight: "700",
    marginBottom: 14,
  },
  guideBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  guideText: {
    flex: 1,
    fontSize: 12,
    color: "#FECACA",
    lineHeight: 18,
  },
  confirmBtn: {
    backgroundColor: "#EF4444",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
});
