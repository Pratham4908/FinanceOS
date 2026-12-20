import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { createId } from "@/lib/id";
import { safeGoBack } from "@/lib/navigationBack";
import { showAlert } from "@/lib/dialog";
import { useFinanceStore } from "@/lib/store";
import { parseVoiceTranscript } from "@/lib/voiceParser";
import {
  BackgroundVoiceStatus,
  clearPendingBackgroundVoiceUtterances,
  deleteVoiceListeningSchedule,
  formatScheduleTime,
  getAndroidBackgroundMicPolicySummary,
  getBackgroundVoiceStatus,
  getPendingBackgroundVoiceUtterances,
  getVoiceListeningSchedules,
  getVoiceScheduleLogs,
  pauseBackgroundVoiceListening,
  PendingVoiceUtterance,
  removePendingBackgroundVoiceUtterance,
  resumeBackgroundVoiceListening,
  startBackgroundVoiceListening,
  stopBackgroundVoiceListening,
  toggleVoiceListeningSchedule,
  upsertVoiceListeningSchedule,
  VoiceListeningSchedule,
  VoiceScheduleLogEntry,
} from "@/lib/voiceSchedule";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function VoiceBackgroundScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { accounts, addTransaction } = useFinanceStore();

  const [status, setStatus] = useState<BackgroundVoiceStatus>({
    isRunning: false,
    isPaused: false,
    startedAt: 0,
    lastError: null,
    pendingCount: 0,
  });
  const [schedules, setSchedules] = useState<VoiceListeningSchedule[]>([]);
  const [pendingUtterances, setPendingUtterances] = useState<PendingVoiceUtterance[]>([]);
  const [logs, setLogs] = useState<VoiceScheduleLogEntry[]>([]);

  const [newLabel, setNewLabel] = useState("Workday Window");
  const [startHourStr, setStartHourStr] = useState("8");
  const [startMinStr, setStartMinStr] = useState("0");
  const [endHourStr, setEndHourStr] = useState("13");
  const [endMinStr, setEndMinStr] = useState("0");
  const [importingId, setImportingId] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    const [svcStatus, scheds, pending, schedLogs] = await Promise.all([
      getBackgroundVoiceStatus(),
      getVoiceListeningSchedules(),
      getPendingBackgroundVoiceUtterances(),
      getVoiceScheduleLogs(),
    ]);
    setStatus(svcStatus);
    setSchedules(scheds);
    setPendingUtterances(pending);
    setLogs(schedLogs);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleAddPresetWindow = async (label: string, sh: number, sm: number, eh: number, em: number) => {
    try {
      const updated = await upsertVoiceListeningSchedule({
        label,
        startHour: sh,
        startMinute: sm,
        endHour: eh,
        endMinute: em,
        daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
        enabled: true,
        language: "auto",
      });
      setSchedules(updated);
    } catch (e: any) {
      showAlert("Schedule Error", e?.message || "Could not save schedule.");
    }
  };

  const handleSaveCustomWindow = async () => {
    const sh = Number(startHourStr);
    const sm = Number(startMinStr);
    const eh = Number(endHourStr);
    const em = Number(endMinStr);
    if (
      !Number.isInteger(sh) || sh < 0 || sh > 23 ||
      !Number.isInteger(sm) || sm < 0 || sm > 59 ||
      !Number.isInteger(eh) || eh < 0 || eh > 23 ||
      !Number.isInteger(em) || em < 0 || em > 59
    ) {
      showAlert("Invalid Window", "Enter valid hours (0–23) and minutes (0–59).");
      return;
    }
    await handleAddPresetWindow(newLabel, sh, sm, eh, em);
  };

  const handleImportPendingUtterance = async (utterance: PendingVoiceUtterance) => {
    if (importingId === utterance.id) return;
    const defaultAccount = accounts[0];
    if (!defaultAccount) {
      showAlert("Add Account", "Create an account first before importing voice entries.");
      return;
    }
    const parsed = parseVoiceTranscript(utterance.text, { accounts });
    const ready = parsed.items.filter((i) => i.amount && i.amount > 0);
    if (ready.length === 0) {
      showAlert("Needs Clarification", `Open Voice Logger to complete "${utterance.text}".`);
      return;
    }
    setImportingId(utterance.id);
    let savedCount = 0;
    try {
      for (const draft of ready) {
        await addTransaction({
          id: createId(),
          accountId: draft.matchedAccountId || defaultAccount.id,
          amount: draft.amount!,
          type: draft.type,
          category: draft.category,
          subcategory: draft.subcategory,
          merchant: draft.merchant || draft.description,
          note: `Background Voice: ${utterance.text}`,
          paymentMethod: draft.paymentMethod || "UPI",
          date: draft.date,
          source: "voice",
          tags: ["voice", "background_voice"],
        });
        savedCount++;
      }
      await removePendingBackgroundVoiceUtterance(utterance.id);
      setPendingUtterances((prev) => prev.filter((item) => item.id !== utterance.id));
      showAlert("Saved", `Recorded ${savedCount} transaction(s) from "${utterance.text}".`);
    } catch (e: any) {
      showAlert(
        "Import Error",
        savedCount > 0
          ? `Recorded ${savedCount} transaction(s) before an error occurred: ${e?.message || "unknown error"}`
          : e?.message || "Could not record voice transaction."
      );
    } finally {
      setImportingId(null);
    }
  };

  const handleDismissPendingUtterance = async (id: string) => {
    await removePendingBackgroundVoiceUtterance(id);
    setPendingUtterances((prev) => prev.filter((item) => item.id !== id));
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
            onPress={() => safeGoBack("/voice")}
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
            Background Voice & Schedules
          </Text>
          <Pressable style={s.backBtn} onPress={() => void refreshAll()}>
            <Ionicons name="refresh" size={18} color={colors.primary} />
          </Pressable>
        </View>

        {/* Foreground Service Control Card */}
        <View style={s.card}>
          <View style={s.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>
                {status.isRunning
                  ? status.isPaused
                    ? "Continuous Mic: Paused"
                    : "Continuous Mic Active · Silent VAD"
                  : "Continuous Background Mic: Off"}
              </Text>
              <Text style={s.cardSub}>
                {status.isRunning && !status.isPaused
                  ? `Holds one steady low-power microphone stream in the background without cycling on/off or beeping during silence. Speech segments captured: ${status.speechEventsDetected ?? 0}. Zero raw audio saved.`
                  : "Keeps a continuous silent microphone stream active in background with a persistent Pause / Resume / Stop notification. Zero raw audio files are ever saved."}
              </Text>
            </View>
            <Ionicons
              name={status.isRunning ? (status.isPaused ? "pause-circle" : "radio") : "mic-off-outline"}
              size={28}
              color={status.isRunning ? (status.isPaused ? colors.amber : colors.green) : colors.secondary}
            />
          </View>

          {status.lastError ? <Text style={s.errorText}>{status.lastError}</Text> : null}

          <View style={s.controlRow}>
            {!status.isRunning ? (
              <Pressable
                style={[s.btnPrimary, { flex: 1 }]}
                onPress={() => {
                  void startBackgroundVoiceListening("auto")
                    .then(refreshAll)
                    .catch((e: any) => showAlert("Cannot Start", e?.message || "Unavailable."));
                }}
              >
                <Ionicons name="play" size={16} color={colors.onPrimary} />
                <Text style={s.btnPrimaryText}>Start Foreground Listening</Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={[s.btnSecondary, { flex: 1 }]}
                  onPress={() => {
                    const op = status.isPaused ? resumeBackgroundVoiceListening() : pauseBackgroundVoiceListening();
                    void op.then(refreshAll);
                  }}
                >
                  <Ionicons name={status.isPaused ? "play" : "pause"} size={16} color={colors.text} />
                  <Text style={s.btnSecondaryText}>{status.isPaused ? "Resume" : "Pause"}</Text>
                </Pressable>
                <Pressable
                  style={[s.btnPrimary, { flex: 1, backgroundColor: colors.rose }]}
                  onPress={() => void stopBackgroundVoiceListening().then(refreshAll)}
                >
                  <Ionicons name="stop" size={16} color="#FFFFFF" />
                  <Text style={s.btnPrimaryText}>Stop</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>

        {/* Pending Spoken Utterances Queue */}
        {pendingUtterances.length > 0 && (
          <View style={s.card}>
            <View style={s.rowBetween}>
              <Text style={s.cardTitle}>Captured Voice Queue ({pendingUtterances.length})</Text>
              <Pressable
                onPress={() => void clearPendingBackgroundVoiceUtterances().then(refreshAll)}
              >
                <Text style={s.linkText}>Clear Queue</Text>
              </Pressable>
            </View>
            {pendingUtterances.map((item) => (
              <View key={item.id} style={s.itemRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={s.itemTitle}>“{item.text}”</Text>
                  <Text style={s.itemSub}>
                    {new Date(item.capturedAt).toLocaleString()} · {item.locale}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Pressable
                    style={s.smallAddBtn}
                    onPress={() => void handleImportPendingUtterance(item)}
                  >
                    <Text style={s.smallAddText}>Import</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleDismissPendingUtterance(item.id)}
                    hitSlop={8}
                    accessibilityLabel="Dismiss pending utterance"
                  >
                    <Ionicons name="close-circle-outline" size={20} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Scheduled Listening Windows */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Listening Schedules</Text>
          <Text style={s.cardSub}>
            Configure multiple daily schedules (for example 8:00 AM – 1:00 PM or 2:00 PM – 6:00 PM).
          </Text>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
            <Pressable
              style={s.presetChip}
              onPress={() => void handleAddPresetWindow("Morning Window", 8, 0, 13, 0)}
            >
              <Text style={s.presetChipText}>+ 8 AM – 1 PM</Text>
            </Pressable>
            <Pressable
              style={s.presetChip}
              onPress={() => void handleAddPresetWindow("Afternoon Window", 14, 0, 18, 0)}
            >
              <Text style={s.presetChipText}>+ 2 PM – 6 PM</Text>
            </Pressable>
          </View>

          <View style={s.customBox}>
            <TextInput
              style={s.input}
              value={newLabel}
              onChangeText={setNewLabel}
              placeholder="Window label"
              placeholderTextColor={colors.muted}
            />
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <Text style={s.smallLabel}>From</Text>
              <TextInput style={[s.input, s.timeBox]} keyboardType="numeric" value={startHourStr} onChangeText={setStartHourStr} />
              <Text style={s.smallLabel}>:</Text>
              <TextInput style={[s.input, s.timeBox]} keyboardType="numeric" value={startMinStr} onChangeText={setStartMinStr} />
              <Text style={s.smallLabel}>To</Text>
              <TextInput style={[s.input, s.timeBox]} keyboardType="numeric" value={endHourStr} onChangeText={setEndHourStr} />
              <Text style={s.smallLabel}>:</Text>
              <TextInput style={[s.input, s.timeBox]} keyboardType="numeric" value={endMinStr} onChangeText={setEndMinStr} />
            </View>
            <Pressable style={s.btnPrimary} onPress={() => void handleSaveCustomWindow()}>
              <Text style={s.btnPrimaryText}>Add Custom Schedule</Text>
            </Pressable>
          </View>

          {schedules.length === 0 ? (
            <Text style={s.emptyText}>No schedules added yet.</Text>
          ) : (
            schedules.map((sched) => (
              <View key={sched.id} style={s.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.itemTitle}>{sched.label}</Text>
                  <Text style={s.itemSub}>
                    {formatScheduleTime(sched.startHour, sched.startMinute)} – {formatScheduleTime(sched.endHour, sched.endMinute)} ·{" "}
                    {sched.daysOfWeek.length === 7 ? "Every day" : sched.daysOfWeek.map((d) => DAY_LABELS[d]).join(", ")}
                  </Text>
                </View>
                <Switch
                  value={sched.enabled}
                  onValueChange={(val) => void toggleVoiceListeningSchedule(sched.id, val).then(setSchedules)}
                />
                <Pressable
                  style={{ marginLeft: 8 }}
                  onPress={() => void deleteVoiceListeningSchedule(sched.id).then(setSchedules)}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.rose} />
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* Android Policy & Schedule Execution History */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Android 14–16 Privacy & Restrictions</Text>
          <Text style={s.cardSub}>{getAndroidBackgroundMicPolicySummary()}</Text>

          {logs.length > 0 && (
            <View style={{ marginTop: 8, gap: 6 }}>
              <Text style={[s.cardTitle, { fontSize: 13 }]}>Recent Schedule Activity</Text>
              {logs.slice(0, 10).map((log) => (
                <View key={log.id} style={s.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemTitle}>{log.label} · {log.event}</Text>
                    <Text style={s.itemSub}>{log.note}</Text>
                    <Text style={s.itemSub}>{new Date(log.timestamp).toLocaleString()}</Text>
                  </View>
                </View>
              ))}
            </View>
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
    rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
    cardTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
    cardSub: { fontSize: 12, color: colors.secondary, lineHeight: 17, marginTop: 2 },
    errorText: { fontSize: 12, color: colors.rose, fontWeight: "700" },
    controlRow: { flexDirection: "row", gap: 10, marginTop: 4 },
    btnPrimary: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 11,
      paddingHorizontal: 14,
    },
    btnPrimaryText: { color: colors.onPrimary, fontSize: 13, fontWeight: "800" },
    btnSecondary: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingVertical: 11,
      paddingHorizontal: 14,
    },
    btnSecondaryText: { color: colors.text, fontSize: 13, fontWeight: "800" },
    presetChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: colors.lightBlue,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    presetChipText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
    customBox: { gap: 8, paddingTop: 6 },
    input: {
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },
    timeBox: { width: 48, textAlign: "center" },
    smallLabel: { fontSize: 12, fontWeight: "700", color: colors.secondary },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    itemTitle: { fontSize: 13.5, fontWeight: "800", color: colors.text },
    itemSub: { fontSize: 11.5, color: colors.secondary, marginTop: 2 },
    emptyText: { fontSize: 12.5, color: colors.secondary },
    linkText: { fontSize: 12, fontWeight: "800", color: colors.primary },
    smallAddBtn: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 9,
      backgroundColor: colors.primary,
    },
    smallAddText: { color: colors.onPrimary, fontSize: 12, fontWeight: "800" },
  });
}
