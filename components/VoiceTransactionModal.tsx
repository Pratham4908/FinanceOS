import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Switch,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { showAlert } from "@/lib/dialog";
import { triggerHaptic } from "@/lib/haptics";
import { createId } from "@/lib/id";
import { formatCurrency } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import {
  CustomCategory,
  getAllCategories,
  getCustomCategories,
} from "@/lib/categories";
import {
  applyClarificationToDraft,
  parseVoiceTranscript,
} from "@/lib/voiceParser";
import { parseVoiceTranscriptWithGemini } from "@/lib/geminiService";
import {
  confirmDeleteVoiceTransaction,
  executeVoiceCommand,
  parseVoiceCommand,
  VoiceCommandExecutionResult,
} from "@/lib/voiceCommands";
import {
  getVoiceCaptureAvailability,
  pauseVoiceRecognition,
  resumeVoiceRecognition,
  startVoiceRecognition,
  stopVoiceRecognition,
  subscribeToVoiceEvents,
  VoiceAvailability,
  VoiceRecognitionState,
} from "@/lib/voiceCapture";
import {
  getBackgroundVoiceStatus,
  getPendingBackgroundVoiceUtterances,
  PendingVoiceUtterance,
  removePendingBackgroundVoiceUtterance,
  startBackgroundVoiceListening,
  stopBackgroundVoiceListening,
} from "@/lib/voiceSchedule";
import { VoiceLanguage, VoiceTransactionDraft } from "@/lib/voiceTypes";

const LANGUAGE_OPTIONS: Array<{ id: VoiceLanguage | "auto"; label: string }> = [
  { id: "auto", label: "Auto (EN/HI/MR)" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
  { id: "hi", label: "हिन्दी" },
  { id: "mr", label: "मराठी" },
];

const QUICK_SAMPLE_PHRASES = [
  { label: "Idli ₹30", text: "I spent 30 rupees on idli." },
  { label: "Biryani ₹60", text: "Aaj maine 60 rupaye ka veg biryani khaya." },
  { label: "Petrol ₹150", text: "Petrol ke liye 150 rupees diye." },
  { label: "Chai & Samosa", text: "20 rupaye ka chai aur 50 ka samosa." },
  { label: "Marathi Chaha", text: "Mi aaj 40 rupaye chaha ani vadapav var kharch kele." },
  { label: "Unclear ₹250", text: "I spent 250." },
  { label: "Edit ₹80", text: "Change last amount to 80." },
];

export interface VoiceLoggerPanelProps {
  onTransactionSaved?: (transactionIds: string[]) => void;
  onClose?: () => void;
  initialMode?: "tap" | "continuous";
}

export function VoiceLoggerPanel({
  onTransactionSaved,
  onClose,
  initialMode = "tap",
}: VoiceLoggerPanelProps) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { accounts, hideBalances, addTransaction, deleteTransaction } = useFinanceStore();

  const [mode, setMode] = useState<"tap" | "continuous">(initialMode);
  const [language, setLanguage] = useState<VoiceLanguage | "auto">("auto");
  const [recState, setRecState] = useState<VoiceRecognitionState>("idle");
  const [availability, setAvailability] = useState<VoiceAvailability | null>(null);
  const [transcript, setTranscript] = useState("");
  const [partialText, setPartialText] = useState("");
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [drafts, setDrafts] = useState<VoiceTransactionDraft[]>([]);
  const [clarificationInputs, setClarificationInputs] = useState<Record<string, string>>({});
  const [commandResult, setCommandResult] = useState<VoiceCommandExecutionResult | null>(null);
  const [lastSavedIds, setLastSavedIds] = useState<string[]>([]);
  const [geminiParsing, setGeminiParsing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bgContinuousActive, setBgContinuousActive] = useState(false);
  const [pendingBgUtterances, setPendingBgUtterances] = useState<PendingVoiceUtterance[]>([]);
  const [activePendingBgId, setActivePendingBgId] = useState<string | null>(null);

  const bars = useRef(Array.from({ length: 14 }, () => new Animated.Value(0.2))).current;
  const barAnimTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latestRms = useRef<number>(0);
  const recStateRef = useRef<VoiceRecognitionState>(recState);
  recStateRef.current = recState;

  const allCategories = useMemo(() => getAllCategories(customCategories), [customCategories]);

  const refreshBackgroundVoiceState = useCallback(async () => {
    const [st, pending] = await Promise.all([
      getBackgroundVoiceStatus(),
      getPendingBackgroundVoiceUtterances(),
    ]);
    setBgContinuousActive(st.isRunning && !st.isPaused);
    setPendingBgUtterances(pending);
  }, []);

  useEffect(() => {
    void getVoiceCaptureAvailability().then(setAvailability);
    void getCustomCategories().then(setCustomCategories);
    void refreshBackgroundVoiceState();
  }, [refreshBackgroundVoiceState]);

  const processTranscriptInput = useCallback(
    (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      setTranscript(clean);
      setPartialText("");
      setStatusError(null);

      // First check if user is answering an active clarification prompt
      const waitingClarification = drafts.find((d) => d.clarificationNeeded);
      if (waitingClarification && !/\b(?:change|delete|undo|show)\b/i.test(clean)) {
        const updated = applyClarificationToDraft(waitingClarification, clean, {
          accounts,
          customCategories,
        });
        setDrafts((prev) => prev.map((d) => (d.tempId === waitingClarification.tempId ? updated : d)));
        return;
      }

      // Check voice command (edit amount, switch payment, undo, query)
      const cmd = parseVoiceCommand(clean);
      if (cmd) {
        const res = executeVoiceCommand(cmd);
        setCommandResult(res);
        setDrafts([]);
        return;
      }

      setCommandResult(null);
      const parsed = parseVoiceTranscript(clean, {
        accounts,
        customCategories,
        languageHint: language === "auto" ? undefined : language,
      });
      setDrafts(parsed.items);
    },
    [accounts, customCategories, drafts, language]
  );

  const processTranscriptRef = useRef(processTranscriptInput);
  processTranscriptRef.current = processTranscriptInput;
  const refreshBgRef = useRef(refreshBackgroundVoiceState);
  refreshBgRef.current = refreshBackgroundVoiceState;

  useEffect(() => {
    const unsub = subscribeToVoiceEvents({
      onState: (next) => {
        setRecState(next);
        if (next === "idle") setPartialText("");
      },
      onPartial: (text) => setPartialText(text),
      onResult: (text) => processTranscriptRef.current(text),
      onRms: (rmsDb) => {
        latestRms.current = Math.max(0, Math.min(1, (rmsDb + 2) / 12));
      },
      onError: (code, msg) => {
        setStatusError(msg);
        if (code !== "NO_MATCH" && code !== "SPEECH_TIMEOUT" && code !== "PIPE_FALLBACK") {
          setRecState("idle");
          setPartialText("");
        }
      },
    });

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" && (recStateRef.current === "listening" || recStateRef.current === "processing")) {
        void pauseVoiceRecognition();
      } else if (nextState === "active") {
        void refreshBgRef.current();
      }
    });

    return () => {
      unsub();
      appStateSub.remove();
    };
  }, []);

  useEffect(() => {
    if (recState === "listening") {
      barAnimTimer.current = setInterval(() => {
        const base = Math.max(0.22, latestRms.current);
        bars.forEach((anim, idx) => {
          const wave = Math.sin(Date.now() / 180 + idx * 0.65) * 0.28 + base;
          Animated.timing(anim, {
            toValue: Math.max(0.18, Math.min(1, wave)),
            duration: 110,
            useNativeDriver: false,
          }).start();
        });
      }, 120);
    } else {
      if (barAnimTimer.current) {
        clearInterval(barAnimTimer.current);
        barAnimTimer.current = null;
      }
      bars.forEach((anim) => {
        Animated.timing(anim, {
          toValue: 0.16,
          duration: 160,
          useNativeDriver: false,
        }).start();
      });
    }
    return () => {
      if (barAnimTimer.current) clearInterval(barAnimTimer.current);
    };
  }, [bars, recState]);

  useEffect(() => {
    return () => {
      void stopVoiceRecognition();
    };
  }, []);

  const handleParseWithGemini = async () => {
    const clean = (transcript || "").trim();
    if (!clean || geminiParsing) return;
    setGeminiParsing(true);
    setCommandResult(null);
    try {
      const res = await parseVoiceTranscriptWithGemini(clean, {
        accounts,
        customCategories,
        languageHint: language === "auto" ? undefined : language,
      });
      setDrafts(res.items);
      if (res.provider !== "gemini_live") {
        showAlert(
          "Using On-Device Parser",
          "Live Gemini AI is not configured yet (connect a Gemini key in Settings or sign in to Supabase)."
        );
      } else {
        void triggerHaptic("success");
      }
    } finally {
      setGeminiParsing(false);
    }
  };

  const handleMicPress = async () => {
    setStatusError(null);
    if (recState === "listening" || recState === "processing") {
      await stopVoiceRecognition();
      setRecState("idle");
      setPartialText("");
      return;
    }
    if (recState === "paused") {
      await resumeVoiceRecognition();
      return;
    }
    try {
      void triggerHaptic("medium");
      await startVoiceRecognition({
        language,
        continuous: mode === "continuous",
        preferOffline: false,
      });
    } catch (e: any) {
      setRecState("idle");
      setStatusError(e?.message || "Speech recognition unavailable on this device.");
    }
  };

  const updateDraft = (tempId: string, patch: Partial<VoiceTransactionDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.tempId !== tempId) return d;
        const merged = { ...d, ...patch };
        const stillMissingAmount = !merged.amount || merged.amount <= 0;
        const stillMissingDesc = !merged.description || merged.description === "Unspecified Expense";
        return {
          ...merged,
          clarificationNeeded: stillMissingAmount || stillMissingDesc,
        };
      })
    );
  };

  const handleSaveDrafts = async (targetDrafts: VoiceTransactionDraft[]) => {
    if (saving) return;
    const ready = targetDrafts.filter((d) => d.amount && d.amount > 0);
    if (ready.length === 0) {
      showAlert("Amount Required", "Specify or edit a valid amount before saving.");
      return;
    }
    const defaultAccount = accounts[0];
    if (!defaultAccount) {
      showAlert("No Account", "Create an account in Accounts & Banks first.");
      return;
    }

    setSaving(true);
    const savedNow: string[] = [];
    try {
      for (const draft of ready) {
        const accountId =
          draft.matchedAccountId && accounts.some((a) => a.id === draft.matchedAccountId)
            ? draft.matchedAccountId
            : defaultAccount.id;
        const txId = createId();
        await addTransaction({
          id: txId,
          accountId,
          amount: draft.amount!,
          type: draft.type,
          category: draft.category,
          subcategory: draft.subcategory,
          merchant: draft.merchant || draft.description,
          note: `Voice (${draft.language}): ${draft.rawSegment}`,
          paymentMethod: draft.paymentMethod || "UPI",
          date: draft.date,
          source: "voice",
          tags: ["voice", `lang:${draft.language}`],
        });
        savedNow.push(txId);
      }

      if (activePendingBgId) {
        await removePendingBackgroundVoiceUtterance(activePendingBgId);
        setPendingBgUtterances((prev) => prev.filter((item) => item.id !== activePendingBgId));
        setActivePendingBgId(null);
      }
      setLastSavedIds(savedNow);
      setDrafts((prev) => prev.filter((d) => !ready.some((r) => r.tempId === d.tempId)));
      onTransactionSaved?.(savedNow);
    } catch (e: any) {
      showAlert("Save Failed", e?.message || "Could not save voice transaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleUndoLastSaved = () => {
    if (lastSavedIds.length === 0) return;
    lastSavedIds.forEach((id) => deleteTransaction(id));
    setLastSavedIds([]);
    showAlert("Undone", "Removed the last saved voice transaction(s).");
  };

  return (
    <View style={{ gap: 14 }}>
      {/* Privacy + Mode Row */}
      <View style={s.modeCard}>
        <View style={s.modeRow}>
          {(
            [
              { id: "tap", label: "Tap-to-Talk", icon: "mic-outline" },
              { id: "continuous", label: "Continuous", icon: "radio-outline" },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <Pressable
                key={item.id}
                style={[s.modePill, active && s.modePillActive]}
                onPress={() => {
                  if (recState === "listening" || recState === "processing") void stopVoiceRecognition();
                  setMode(item.id);
                }}
              >
                <Ionicons name={item.icon} size={15} color={active ? colors.primary : colors.secondary} />
                <Text style={[s.modePillText, active && s.modePillTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 10 }}>
          {LANGUAGE_OPTIONS.map((opt) => {
            const selected = language === opt.id;
            return (
              <Pressable
                key={opt.id}
                style={[s.langPill, selected && s.langPillActive]}
                onPress={() => setLanguage(opt.id)}
              >
                <Text style={[s.langPillText, selected && s.langPillTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={s.privacyHint}>
          Speech is converted to structured text only. No raw audio is saved.
          {availability && !availability.available ? " Speech service unavailable — type or use presets below." : ""}
        </Text>

        {Platform.OS === "android" && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 10,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "800", color: colors.text }}>
                Continuous Mic in Background (Zero Beep)
              </Text>
              <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 1 }}>
                Keeps mic continuously on via silent VAD even when app is closed.
              </Text>
            </View>
            <Switch
              value={bgContinuousActive}
              onValueChange={(next) => {
                if (next) {
                  void stopVoiceRecognition().then(() =>
                    startBackgroundVoiceListening(language)
                      .then(() => setBgContinuousActive(true))
                      .catch((e: any) => showAlert("Cannot Start", e?.message || "Microphone permission required."))
                  );
                } else {
                  void stopBackgroundVoiceListening().then(() => setBgContinuousActive(false));
                }
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
        )}
      </View>

      {/* Active Microphone Visualizer & Button */}
      <View style={s.micStage}>
        <View style={s.stateBadgeRow}>
          <View
            style={[
              s.stateDot,
              {
                backgroundColor:
                  recState === "listening"
                    ? colors.rose
                    : recState === "paused"
                      ? colors.amber
                      : colors.muted,
              },
            ]}
          />
          <Text style={s.stateLabel}>
            {recState === "listening"
              ? mode === "continuous"
                ? "CONTINUOUS LISTENING ON"
                : "LISTENING — SPEAK NOW"
              : recState === "paused"
                ? "PAUSED"
                : recState === "processing"
                  ? "PROCESSING SPEECH"
                  : "MIC READY"}
          </Text>
        </View>

        <View style={s.waveformRow}>
          {bars.map((val, idx) => (
            <Animated.View
              key={idx}
              style={[
                s.waveBar,
                {
                  backgroundColor: recState === "listening" ? colors.primary : colors.border,
                  height: val.interpolate({ inputRange: [0, 1], outputRange: [8, 44] }),
                },
              ]}
            />
          ))}
        </View>

        <View style={s.micControlsRow}>
          <Pressable
            style={[
              s.micButton,
              recState === "listening" && { backgroundColor: colors.rose },
            ]}
            onPress={() => void handleMicPress()}
            accessibilityRole="button"
            accessibilityLabel={recState === "listening" ? "Stop voice capture" : "Start voice capture"}
          >
            <Ionicons
              name={recState === "listening" ? "stop" : "mic"}
              size={28}
              color={colors.onPrimary}
            />
          </Pressable>

          {mode === "continuous" && recState === "listening" && (
            <Pressable style={s.pauseBtn} onPress={() => void pauseVoiceRecognition()}>
              <Ionicons name="pause" size={18} color={colors.text} />
              <Text style={s.pauseBtnText}>Pause</Text>
            </Pressable>
          )}
        </View>

        {partialText ? (
          <Text style={s.partialTranscript}>“{partialText}”</Text>
        ) : null}

        {statusError ? <Text style={s.errorBanner}>{statusError}</Text> : null}
      </View>

      {/* Spoken or Typed Transcript Input */}
      <View style={s.inputCard}>
        <Text style={s.sectionLabel}>TRANSCRIPT OR MANUAL VOICE TEST</Text>
        <TextInput
          style={s.transcriptInput}
          value={transcript}
          onChangeText={setTranscript}
          multiline
          placeholder='Say or type e.g. "Aaj maine 60 rupaye ka veg biryani khaya"'
          placeholderTextColor={colors.muted}
        />
        <View style={s.parseRow}>
          <Pressable style={s.parseBtn} onPress={() => processTranscriptInput(transcript)}>
            <Ionicons name="flash-outline" size={15} color={colors.onPrimary} />
            <Text style={s.parseBtnText}>Parse Voice Entry</Text>
          </Pressable>
          <Pressable
            style={[s.samplePill, { paddingVertical: 10, paddingHorizontal: 12, opacity: geminiParsing ? 0.6 : 1 }]}
            disabled={geminiParsing || !transcript.trim()}
            onPress={() => void handleParseWithGemini()}
          >
            <Text style={s.samplePillText}>
              {geminiParsing ? "Gemini…" : "✨ Gemini AI"}
            </Text>
          </Pressable>
          {transcript ? (
            <Pressable
              style={s.clearBtn}
              onPress={() => {
                setTranscript("");
                setDrafts([]);
                setCommandResult(null);
              }}
            >
              <Text style={s.clearBtnText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 10 }}>
          {QUICK_SAMPLE_PHRASES.map((sample) => (
            <Pressable
              key={sample.label}
              style={s.samplePill}
              onPress={() => processTranscriptInput(sample.text)}
            >
              <Text style={s.samplePillText}>{sample.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Pending Background Voice Captures */}
      {pendingBgUtterances.length > 0 && (
        <View style={s.modeCard}>
          <View style={s.draftHeaderRow}>
            <Text style={s.sectionLabel}>BACKGROUND CAPTURES ({pendingBgUtterances.length})</Text>
            <Pressable onPress={() => void refreshBackgroundVoiceState()}>
              <Text style={s.saveAllText}>Refresh</Text>
            </Pressable>
          </View>
          <View style={{ gap: 8, marginTop: 8 }}>
            {pendingBgUtterances.slice(0, 5).map((item) => (
              <View
                key={item.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }} numberOfLines={2}>
                    &ldquo;{item.text}&rdquo;
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 2 }}>
                    {new Date(item.capturedAt).toLocaleTimeString()} · {item.locale}
                  </Text>
                </View>
                <Pressable
                  style={s.samplePill}
                  onPress={() => {
                    setActivePendingBgId(item.id);
                    processTranscriptInput(item.text);
                  }}
                >
                  <Text style={s.samplePillText}>Review</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    void removePendingBackgroundVoiceUtterance(item.id).then(() => {
                      setPendingBgUtterances((prev) => prev.filter((x) => x.id !== item.id));
                      if (activePendingBgId === item.id) setActivePendingBgId(null);
                    });
                  }}
                  hitSlop={8}
                  accessibilityLabel="Dismiss background capture"
                >
                  <Ionicons name="close-circle-outline" size={20} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Voice Command Response Banner */}
      {commandResult && (
        <View style={s.commandCard}>
          <Text style={s.commandTitle}>{commandResult.title}</Text>
          <Text style={s.commandBody}>{commandResult.message}</Text>
          {commandResult.requiresConfirmation && commandResult.pendingTransactionId && (
            <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
              <Pressable
                style={[s.confirmBtn, { backgroundColor: colors.rose }]}
                onPress={() => {
                  const deleted = confirmDeleteVoiceTransaction(commandResult.pendingTransactionId!);
                  setCommandResult(
                    deleted
                      ? { executed: true, title: "Deleted", message: "Removed your last voice transaction." }
                      : { executed: false, title: "Not found", message: "Transaction already removed." }
                  );
                }}
              >
                <Text style={s.confirmBtnText}>Confirm Delete</Text>
              </Pressable>
              <Pressable style={s.clearBtn} onPress={() => setCommandResult(null)}>
                <Text style={s.clearBtnText}>Cancel</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Undo Banner */}
      {lastSavedIds.length > 0 && (
        <View style={s.undoCard}>
          <Text style={s.undoText}>
            Saved {lastSavedIds.length} voice transaction{lastSavedIds.length === 1 ? "" : "s"} to your ledger.
          </Text>
          <Pressable style={s.undoBtn} onPress={handleUndoLastSaved}>
            <Ionicons name="arrow-undo" size={14} color={colors.primary} />
            <Text style={s.undoBtnText}>Undo</Text>
          </Pressable>
        </View>
      )}

      {/* Draft Transaction Confirmation Cards */}
      {drafts.length > 0 && (
        <View style={{ gap: 12 }}>
          <View style={s.draftHeaderRow}>
            <Text style={s.sectionLabel}>REVIEW & CONFIRM ({drafts.length})</Text>
            {drafts.length > 1 && (
              <Pressable onPress={() => void handleSaveDrafts(drafts)} disabled={saving}>
                <Text style={s.saveAllText}>{saving ? "Saving…" : "Save All"}</Text>
              </Pressable>
            )}
          </View>

          {drafts.map((draft) => {
            const matchedAccount =
              accounts.find((a) => a.id === draft.matchedAccountId) ?? accounts[0];
            return (
              <View key={draft.tempId} style={s.draftCard}>
                {draft.clarificationNeeded && draft.clarificationPrompt ? (
                  <View style={s.clarificationBox}>
                    <Text style={s.clarificationTitle}>Clarification Needed</Text>
                    <Text style={s.clarificationPrompt}>{draft.clarificationPrompt}</Text>
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                      <TextInput
                        style={s.clarifyInput}
                        value={clarificationInputs[draft.tempId] || ""}
                        onChangeText={(txt) =>
                          setClarificationInputs((prev) => ({ ...prev, [draft.tempId]: txt }))
                        }
                        placeholder='Type or speak reply (e.g. "Auto fare")'
                        placeholderTextColor={colors.muted}
                      />
                      <Pressable
                        style={s.clarifyApplyBtn}
                        onPress={() => {
                          const reply = clarificationInputs[draft.tempId] || "";
                          const updated = applyClarificationToDraft(draft, reply, {
                            accounts,
                            customCategories,
                          });
                          setDrafts((prev) => prev.map((d) => (d.tempId === draft.tempId ? updated : d)));
                        }}
                      >
                        <Text style={s.clarifyApplyText}>Apply</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <View style={s.draftTopRow}>
                  <View style={s.badgePill}>
                    <Text style={s.badgeText}>
                      {draft.type.toUpperCase()} · {draft.language.toUpperCase()} · {Math.round(draft.confidence * 100)}%
                    </Text>
                  </View>
                  <Text style={s.dateText}>
                    {new Date(draft.date).toLocaleDateString()}
                    {draft.transactionTime ? ` ${draft.transactionTime}` : ""}
                  </Text>
                </View>

                <View style={s.editFieldRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.fieldLabel}>Description</Text>
                    <TextInput
                      style={s.fieldInput}
                      value={draft.description}
                      onChangeText={(v) => updateDraft(draft.tempId, { description: v })}
                    />
                  </View>
                  <View style={{ width: 110 }}>
                    <Text style={s.fieldLabel}>Amount (₹)</Text>
                    <TextInput
                      style={[s.fieldInput, { textAlign: "right", fontWeight: "900" }]}
                      keyboardType="numeric"
                      value={draft.amount ? String(draft.amount) : ""}
                      onChangeText={(v) => {
                        const num = Number(v.replace(/[^0-9.]/g, ""));
                        updateDraft(draft.tempId, { amount: Number.isFinite(num) && num > 0 ? num : null });
                      }}
                    />
                  </View>
                </View>

                <Text style={s.fieldLabel}>Category {draft.subcategory ? `· ${draft.subcategory}` : ""}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 8 }}>
                  {allCategories.slice(0, 14).map((cat) => {
                    const selected = draft.category === cat.name;
                    return (
                      <Pressable
                        key={cat.name}
                        style={[s.chip, selected && s.chipActive]}
                        onPress={() => updateDraft(draft.tempId, { category: cat.name })}
                      >
                        <Text style={[s.chipText, selected && s.chipTextActive]}>{cat.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={s.fieldLabel}>Payment & Account</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 10 }}>
                  {["UPI", "Cash", "Card", "Bank Transfer"].map((pm) => {
                    const selected = draft.paymentMethod === pm;
                    return (
                      <Pressable
                        key={pm}
                        style={[s.chip, selected && s.chipActive]}
                        onPress={() => updateDraft(draft.tempId, { paymentMethod: pm })}
                      >
                        <Text style={[s.chipText, selected && s.chipTextActive]}>{pm}</Text>
                      </Pressable>
                    );
                  })}
                  {accounts.map((acc) => {
                    const selected = matchedAccount?.id === acc.id;
                    return (
                      <Pressable
                        key={acc.id}
                        style={[s.chip, selected && { borderColor: colors.green, backgroundColor: colors.lightBlue }]}
                        onPress={() => updateDraft(draft.tempId, { matchedAccountId: acc.id })}
                      >
                        <Text style={[s.chipText, selected && { color: colors.green, fontWeight: "800" }]}>
                          {acc.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={s.draftFooter}>
                  <Text style={s.previewTotal}>
                    {hideBalances ? "••••" : formatCurrency(draft.amount || 0, false)}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Pressable
                      style={s.clearBtn}
                      onPress={() => setDrafts((prev) => prev.filter((d) => d.tempId !== draft.tempId))}
                    >
                      <Text style={s.clearBtnText}>Discard</Text>
                    </Pressable>
                    <Pressable
                      style={[s.confirmBtn, (!draft.amount || saving) && { opacity: 0.55 }]}
                      disabled={!draft.amount || saving}
                      onPress={() => void handleSaveDrafts([draft])}
                    >
                      <Ionicons name="checkmark-circle" size={16} color={colors.onPrimary} />
                      <Text style={s.confirmBtnText}>Save Entry</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {onClose ? (
        <Pressable style={s.closeFooterBtn} onPress={onClose}>
          <Text style={s.clearBtnText}>Done</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function VoiceTransactionModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={{
            backgroundColor: colors.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: "90%",
            padding: 16,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text }}>Voice Transaction</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close voice modal">
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <VoiceLoggerPanel onClose={onClose} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    modeCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modeRow: {
      flexDirection: "row",
      gap: 8,
    },
    modePill: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modePillActive: {
      borderColor: colors.primary,
      backgroundColor: colors.lightBlue,
    },
    modePillText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    modePillTextActive: {
      color: colors.primary,
      fontWeight: "800",
    },
    langPill: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    langPillActive: {
      borderColor: colors.primary,
      backgroundColor: colors.lightBlue,
    },
    langPillText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    langPillTextActive: {
      color: colors.primary,
    },
    privacyHint: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 10,
      lineHeight: 16,
    },
    micStage: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      gap: 12,
    },
    stateBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    stateDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    stateLabel: {
      fontSize: 11,
      fontWeight: "900",
      color: colors.secondary,
      letterSpacing: 0.7,
    },
    waveformRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      height: 46,
    },
    waveBar: {
      width: 5,
      borderRadius: 3,
    },
    micControlsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    micButton: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    pauseBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pauseBtnText: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
    },
    partialTranscript: {
      fontSize: 13,
      fontStyle: "italic",
      color: colors.primary,
      textAlign: "center",
    },
    errorBanner: {
      fontSize: 12,
      color: colors.rose,
      textAlign: "center",
      fontWeight: "600",
    },
    inputCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionLabel: {
      fontSize: 10.5,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.9,
      marginBottom: 8,
    },
    transcriptInput: {
      minHeight: 68,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      padding: 10,
      color: colors.text,
      fontSize: 14,
      textAlignVertical: "top",
    },
    parseRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    parseBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      borderRadius: 11,
      paddingVertical: 10,
    },
    parseBtnText: {
      color: colors.onPrimary,
      fontSize: 13,
      fontWeight: "800",
    },
    clearBtn: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
    },
    clearBtnText: {
      color: colors.secondary,
      fontSize: 12.5,
      fontWeight: "700",
    },
    samplePill: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    samplePillText: {
      fontSize: 11.5,
      color: colors.text,
      fontWeight: "700",
    },
    commandCard: {
      backgroundColor: colors.lightBlue,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    commandTitle: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.primary,
      marginBottom: 4,
    },
    commandBody: {
      fontSize: 13,
      color: colors.text,
      lineHeight: 18,
    },
    undoCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
    },
    undoText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.green,
      flex: 1,
      marginRight: 8,
    },
    undoBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.card,
    },
    undoBtnText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    draftHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    saveAllText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.primary,
    },
    draftCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    clarificationBox: {
      backgroundColor: colors.lightGold,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: colors.gold,
    },
    clarificationTitle: {
      fontSize: 11,
      fontWeight: "900",
      color: colors.amber,
      marginBottom: 2,
    },
    clarificationPrompt: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
    },
    clarifyInput: {
      flex: 1,
      height: 38,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      color: colors.text,
      fontSize: 13,
    },
    clarifyApplyBtn: {
      height: 38,
      paddingHorizontal: 12,
      borderRadius: 9,
      backgroundColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
    },
    clarifyApplyText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
    draftTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    badgePill: {
      backgroundColor: colors.lightBlue,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    badgeText: {
      fontSize: 10.5,
      fontWeight: "800",
      color: colors.primary,
    },
    dateText: {
      fontSize: 11.5,
      color: colors.secondary,
      fontWeight: "600",
    },
    editFieldRow: {
      flexDirection: "row",
      gap: 10,
    },
    fieldLabel: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.secondary,
      marginBottom: 4,
    },
    fieldInput: {
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      color: colors.text,
      fontSize: 14,
      fontWeight: "700",
    },
    chip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    chipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.lightBlue,
    },
    chipText: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.secondary,
    },
    chipTextActive: {
      color: colors.primary,
      fontWeight: "800",
    },
    draftFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    previewTotal: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.text,
    },
    confirmBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 10,
    },
    confirmBtnText: {
      color: colors.onPrimary,
      fontSize: 12.5,
      fontWeight: "800",
    },
    closeFooterBtn: {
      alignItems: "center",
      paddingVertical: 12,
    },
  });
}
