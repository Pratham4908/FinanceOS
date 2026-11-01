import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { scanUpiSafety } from "../lib/upiFraudDetector";

export const UpiFraudRadarCard: React.FC = () => {
  const [testInput, setTestInput] = useState<string>("refund-support@okaxis");
  const scanResult = useMemo(() => scanUpiSafety(testInput), [testInput]);

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const getThreatColor = () => {
    switch (scanResult.threatLevel) {
      case "critical":
        return "#EF4444";
      case "caution":
        return "#F59E0B";
      default:
        return "#10B981";
    }
  };

  const threatColor = getThreatColor();

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, { backgroundColor: `${threatColor}22` }]}>
            <Ionicons name="shield-checkmark" size={18} color={threatColor} />
          </View>
          <View>
            <Text style={styles.title}>UPI FRAUD RADAR & QR SENTINEL</Text>
            <Text style={styles.subtitle}>Phishing & PIN Collect Request Detection</Text>
          </View>
        </View>

        <View style={[styles.badge, { borderColor: `${threatColor}55`, backgroundColor: `${threatColor}18` }]}>
          <Text style={[styles.badgeText, { color: threatColor }]}>
            {scanResult.threatLevel.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Interactive Scan Input */}
      <View style={styles.scannerBox}>
        <Text style={styles.scannerLabel}>TEST ANY UPI ID / QR LINK</Text>
        <View style={styles.inputRow}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.textInput}
            value={testInput}
            onChangeText={setTestInput}
            placeholder="e.g. payment@upi"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {testInput.length > 0 && (
            <Pressable
              onPress={() => {
                triggerHaptic();
                setTestInput("");
              }}
            >
              <Ionicons name="close-circle" size={16} color="#64748B" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Threat Result Panel */}
      <View style={[styles.resultBanner, { borderColor: `${threatColor}33`, backgroundColor: `${threatColor}10` }]}>
        <View style={styles.resultTop}>
          <Text style={[styles.resultTitle, { color: threatColor }]}>
            {scanResult.threatLevel === "critical"
              ? "🚨 CRITICAL RISK DETECTED"
              : scanResult.threatLevel === "caution"
              ? "⚠️ PROCEED WITH CAUTION"
              : "✅ STANDARD UPI ADDRESS"}
          </Text>
          <Text style={[styles.scoreText, { color: threatColor }]}>
            Risk: {scanResult.threatScore}/100
          </Text>
        </View>

        <Text style={styles.adviceText}>{scanResult.recommendation}</Text>

        {scanResult.matchedFlags.length > 0 && (
          <View style={styles.flagsList}>
            {scanResult.matchedFlags.map((flag, idx) => (
              <View key={idx} style={styles.flagRow}>
                <Ionicons name="warning" size={12} color={threatColor} />
                <Text style={styles.flagText}>{flag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Quick Test Presets */}
      <View style={styles.presetsRow}>
        <Pressable
          style={styles.presetChip}
          onPress={() => {
            triggerHaptic();
            setTestInput("sbi-kyc-update@upi");
          }}
        >
          <Text style={styles.presetText}>Test Phishing</Text>
        </Pressable>

        <Pressable
          style={styles.presetChip}
          onPress={() => {
            triggerHaptic();
            setTestInput("upi://pay?pa=store@okicici&pn=FreshMart");
          }}
        >
          <Text style={styles.presetText}>Test Safe Store</Text>
        </Pressable>

        <Pressable
          style={styles.presetChip}
          onPress={() => {
            triggerHaptic();
            setTestInput("collect-reward@okhdfcbank");
          }}
        >
          <Text style={styles.presetText}>Test Collect Trap</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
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
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  scannerBox: {
    marginBottom: 12,
  },
  scannerLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "600",
  },
  resultBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },
  resultTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  scoreText: {
    fontSize: 11,
    fontWeight: "700",
  },
  adviceText: {
    fontSize: 11,
    color: "#CBD5E1",
    lineHeight: 16,
  },
  flagsList: {
    gap: 4,
    marginTop: 4,
  },
  flagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  flagText: {
    fontSize: 10,
    color: "#FECACA",
    flex: 1,
  },
  presetsRow: {
    flexDirection: "row",
    gap: 6,
  },
  presetChip: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  presetText: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "600",
  },
});

