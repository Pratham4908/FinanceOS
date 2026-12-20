import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatCurrency } from "@/lib/finance";
import { safeGoBack } from "@/lib/navigationBack";
import { showAlert } from "@/lib/dialog";
import { useFinanceStore } from "@/lib/store";
import {
  detectVoiceSmsPairsInLedger,
  dismissReconciliationPair,
  getReconciliationAuditLog,
  getReconciliationPreferences,
  keepBothReconciliationPair,
  mergeExistingVoiceAndSmsPair,
  ReconciliationAuditEntry,
  ReconciliationPreferences,
  saveReconciliationPreferences,
  VoiceSmsCandidatePair,
} from "@/lib/voiceSmsReconciler";

export default function ReconciliationScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { transactions, hideBalances } = useFinanceStore();

  const [prefs, setPrefs] = useState<ReconciliationPreferences>({
    windowMinutes: 180,
    autoMergeHighConfidence: true,
  });
  const [auditLog, setAuditLog] = useState<ReconciliationAuditEntry[]>([]);

  const loadData = useCallback(async () => {
    const [p, logs] = await Promise.all([
      getReconciliationPreferences(),
      getReconciliationAuditLog(),
    ]);
    setPrefs(p);
    setAuditLog(logs);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const candidatePairs = useMemo(
    () => detectVoiceSmsPairsInLedger(transactions, prefs.windowMinutes),
    [transactions, prefs.windowMinutes]
  );

  const handleMerge = async (pair: VoiceSmsCandidatePair) => {
    if (!pair.smsTx) return;
    const ok = await mergeExistingVoiceAndSmsPair(pair.voiceTx.id, pair.smsTx.id);
    if (ok) {
      await loadData();
      showAlert("Merged Cleanly", "Attached bank SMS verification to your Voice entry and prevented duplicate balance deduction.");
    }
  };

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          },
        ]}
      >
        <View style={s.header}>
          <Pressable
            style={s.backBtn}
            onPress={() => safeGoBack("/finance-more")}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text
            style={s.headerTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Voice & SMS Reconciliation
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Matching Settings</Text>
          <Text style={s.cardSub}>
            Detects transactions logged via Voice and Bank SMS within a {prefs.windowMinutes}-minute window to prevent double-counting.
          </Text>

          <View style={s.windowRow}>
            {[60, 180, 720, 1440].map((mins) => {
              const selected = prefs.windowMinutes === mins;
              const label = mins < 120 ? "1 hr" : mins === 180 ? "3 hrs" : mins === 720 ? "12 hrs" : "24 hrs";
              return (
                <Pressable
                  key={mins}
                  style={[s.windowPill, selected && s.windowPillActive]}
                  onPress={() =>
                    void saveReconciliationPreferences({ windowMinutes: mins }).then(setPrefs)
                  }
                >
                  <Text style={[s.windowPillText, selected && s.windowPillTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={s.switchRow}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={s.switchTitle}>Auto-merge high confidence matches</Text>
              <Text style={s.switchSub}>
                When Voice & SMS agree on amount, account, and merchant during auto-sync, verify in place instead of creating 2 entries.
              </Text>
            </View>
            <Switch
              value={prefs.autoMergeHighConfidence}
              onValueChange={(val) =>
                void saveReconciliationPreferences({ autoMergeHighConfidence: val }).then(setPrefs)
              }
            />
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Pending Matches ({candidatePairs.length})</Text>
          {candidatePairs.length === 0 ? (
            <Text style={s.emptyText}>
              No potential Voice + SMS duplicates detected in your current ledger.
            </Text>
          ) : (
            candidatePairs.map((pair) => (
              <View key={pair.id} style={s.pairCard}>
                <View style={s.pairTopRow}>
                  <View
                    style={[
                      s.statusBadge,
                      {
                        backgroundColor:
                          pair.status === "matched"
                            ? "rgba(16, 185, 129, 0.14)"
                            : "rgba(245, 158, 11, 0.14)",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.statusBadgeText,
                        { color: pair.status === "matched" ? colors.green : colors.amber },
                      ]}
                    >
                      {pair.status === "matched" ? "HIGH MATCH" : "POTENTIAL DUPLICATE"} · {Math.round(pair.score * 100)}%
                    </Text>
                  </View>
                  <Text style={s.pairAmount}>{formatCurrency(pair.voiceTx.amount, hideBalances)}</Text>
                </View>

                <Text style={s.pairLine}>
                  🎤 Voice: {pair.voiceTx.merchant || pair.voiceTx.category} ({pair.voiceTx.category}) · {new Date(pair.voiceTx.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </Text>
                {pair.smsTx ? (
                  <Text style={s.pairLine}>
                    📩 SMS: {pair.smsTx.merchant || pair.smsTx.category} · {pair.smsTx.externalId || "Bank Alert"} · {new Date(pair.smsTx.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                ) : null}
                <Text style={s.reasonsText}>{pair.reasons.join(" · ")}</Text>

                <View style={s.actionsRow}>
                  <Pressable style={s.mergeBtn} onPress={() => void handleMerge(pair)}>
                    <Text style={s.mergeBtnText}>Merge (1 Entry)</Text>
                  </Pressable>
                  <Pressable
                    style={s.secondaryBtn}
                    onPress={() => void keepBothReconciliationPair(pair).then(loadData)}
                  >
                    <Text style={s.secondaryBtnText}>Keep Both</Text>
                  </Pressable>
                  <Pressable
                    style={s.secondaryBtn}
                    onPress={() => void dismissReconciliationPair(pair).then(loadData)}
                  >
                    <Text style={s.secondaryBtnText}>Dismiss</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Reconciliation Audit Trail ({auditLog.length})</Text>
          {auditLog.length === 0 ? (
            <Text style={s.emptyText}>No reconciliations recorded yet.</Text>
          ) : (
            auditLog.slice(0, 15).map((entry) => (
              <View key={entry.id} style={s.auditRow}>
                <Text style={s.auditAction}>
                  {entry.action.replace(/_/g, " ").toUpperCase()} · {formatCurrency(entry.amount, hideBalances)}
                </Text>
                <Text style={s.auditNote}>{entry.note}</Text>
                <Text style={s.auditTime}>{new Date(entry.timestamp).toLocaleString()}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 16, gap: 14 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerTitle: {
      flex: 1,
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
      textAlign: "center",
      marginHorizontal: 8,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 10,
    },
    cardTitle: { fontSize: 15.5, fontWeight: "800", color: colors.text },
    cardSub: { fontSize: 12, color: colors.secondary, lineHeight: 17 },
    windowRow: { flexDirection: "row", gap: 8 },
    windowPill: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: "center",
    },
    windowPillActive: { borderColor: colors.primary, backgroundColor: colors.lightBlue },
    windowPillText: { fontSize: 12, fontWeight: "700", color: colors.secondary },
    windowPillTextActive: { color: colors.primary, fontWeight: "800" },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    switchTitle: { fontSize: 13.5, fontWeight: "800", color: colors.text },
    switchSub: { fontSize: 11.5, color: colors.secondary, marginTop: 2, lineHeight: 16 },
    emptyText: { fontSize: 12.5, color: colors.secondary },
    pairCard: {
      borderRadius: 12,
      padding: 12,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 6,
    },
    pairTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    statusBadgeText: { fontSize: 10.5, fontWeight: "900" },
    pairAmount: { fontSize: 16, fontWeight: "900", color: colors.text },
    pairLine: { fontSize: 12.5, color: colors.text, fontWeight: "600" },
    reasonsText: { fontSize: 11.5, color: colors.secondary },
    actionsRow: { flexDirection: "row", gap: 8, marginTop: 4 },
    mergeBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 9,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    mergeBtnText: { color: colors.onPrimary, fontSize: 12, fontWeight: "800" },
    secondaryBtn: {
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: "center",
    },
    secondaryBtnText: { color: colors.text, fontSize: 12, fontWeight: "700" },
    auditRow: {
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 2,
    },
    auditAction: { fontSize: 12, fontWeight: "800", color: colors.primary },
    auditNote: { fontSize: 12, color: colors.text },
    auditTime: { fontSize: 11, color: colors.muted },
  });
}
