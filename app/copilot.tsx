import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors as defaultColors, useTheme, ThemeColors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";
import {
  CopilotMessage,
  CopilotActionCard,
} from "@/lib/copilotEngine";
import {
  AiProviderMode,
  GeminiConnectionSource,
  askGeminiFinancialCopilot,
  generateSmartFinancialIntelligence,
  getActiveGeminiStatus,
  searchTransactionsNaturalLanguage,
} from "@/lib/geminiService";
import { safeGoBack } from "@/lib/navigationBack";
import { formatINR } from "@/lib/finance";
import { createId } from "@/lib/id";

const QUICK_PROMPTS = [
  { label: "📊 Where did money go?", query: "Where did my money go this month?" },
  { label: "🏆 Biggest category?", query: "What is my biggest expense category?" },
  { label: "💳 Saved this week?", query: "How much did I save this week?" },
  { label: "📅 Compare months", query: "Compare this month with last month." },
  { label: "🔍 Find Swiggy / UPI", query: "Find all food expenses this month" },
  { label: "🧠 AI Smart Insights", query: "__SMART_INSIGHTS__" },
  { label: "📈 Portfolio check", query: "How is my investment portfolio performing?" },
  { label: "💰 Reduce expenses", query: "Which expenses can I reduce?" },
];

export default function CopilotScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const store = useFinanceStore();
  const scrollViewRef = useRef<ScrollView>(null);
  const lastInteractionIdRef = useRef<string | null>(null);
  const inputValue = useRef("");

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [providerMode, setProviderMode] = useState<AiProviderMode>("on_device_deterministic");
  const [geminiSource, setGeminiSource] = useState<GeminiConnectionSource>("on_device");
  const [activeModel, setActiveModel] = useState<string>("gemini-4-hydrogen");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getActiveGeminiStatus().then((status) => {
        if (!active) return;
        setGeminiSource(status.source);
        setActiveModel(status.model);
        if (status.configured) {
          setProviderMode("gemini_live");
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "initial_greeting",
      sender: "copilot",
      timestamp: new Date().toISOString(),
      text: "Hi, I'm FinanceOS Copilot. Ask me anything about your spending, weekly savings, month-over-month trends, upcoming recurring bills, or search transactions in natural language.\n\nAll numbers come strictly from your FinanceOS records — zero invented figures.",
      followUps: [
        "Where did my money go this month?",
        "Compare this month with last month.",
        "How much did I save this week?",
        "What are my upcoming recurring expenses?",
      ],
    },
  ]);

  const handleSend = async (queryToSend?: string) => {
    const text = (queryToSend ?? inputValue.current).trim();
    if (!text || thinking) return;

    const displayLabel = text === "__SMART_INSIGHTS__" ? "Run Smart AI Insights & Anomaly Check" : text;
    const mask = (v: number) => (store.hideBalances ? "••••••" : formatINR(v));
    const userMsg: CopilotMessage = {
      id: createId(),
      sender: "user",
      timestamp: new Date().toISOString(),
      text: displayLabel,
    };

    setMessages((prev) => [...prev, userMsg]);
    inputValue.current = "";
    setInput("");
    setThinking(true);

    let copilotMsg: CopilotMessage;
    try {
      if (text === "__SMART_INSIGHTS__") {
        const intel = await generateSmartFinancialIntelligence(store);
        setProviderMode(intel.provider);
        const anomalyLines = intel.anomalies.length
          ? intel.anomalies.map((a) => `• ${a.title}: ${a.detail}`).join("\n")
          : "• No unusual spending spikes detected.";
        const recLines = intel.budgetRecommendations.length
          ? intel.budgetRecommendations.map((r) => `• ${r}`).join("\n")
          : "• Budgets look well paced.";
        const recCandidates = intel.recurringCandidates.length
          ? `\n\n**Recurring Candidates Detected:**\n${intel.recurringCandidates.map((c) => `• ${c.merchant}: ~${mask(c.averageAmount)} (${c.occurrences}x)`).join("\n")}`
          : "";
        copilotMsg = {
          id: createId(),
          sender: "copilot",
          timestamp: new Date().toISOString(),
          text: `${intel.monthlySummary}\n\n**Anomalies:**\n${anomalyLines}\n\n**Budget Guidance:**\n${recLines}${recCandidates}\n\n${intel.disclaimer}`,
          followUps: ["Compare this month with last month.", "Which expenses can I reduce?"],
        };
      } else if (/^(?:find|search|show all|list all)\b/i.test(text)) {
        const searchRes = await searchTransactionsNaturalLanguage(text, store);
        setProviderMode(searchRes.provider);
        const topMatches = searchRes.matches.slice(0, 6)
          .map((t) => `• ${t.merchant || t.category}: ${mask(t.amount)} (${new Date(t.date).toLocaleDateString()})`)
          .join("\n");
        const totalAmt = searchRes.matches.reduce((s, t) => s + t.amount, 0);
        copilotMsg = {
          id: createId(),
          sender: "copilot",
          timestamp: new Date().toISOString(),
          text: `${searchRes.explanation}${searchRes.matches.length ? `\n\n${topMatches}` : ""}`,
          metrics: [
            { label: "Matches", value: String(searchRes.matches.length), color: "blue" },
            { label: "Total", value: mask(totalAmt), color: "gold" },
          ],
          actionCard: {
            type: "view_transactions",
            title: "Open Activity",
            subtitle: "Inspect matching entries",
            actionLabel: "View All",
            route: "/(tabs)/transactions",
          },
        };
      } else {
        const result = await askGeminiFinancialCopilot(text, store, {
          previousInteractionId: lastInteractionIdRef.current ?? undefined,
        });
        setProviderMode(result.provider);
        setGeminiSource(result.source);
        if (result.interactionId) {
          lastInteractionIdRef.current = result.interactionId;
        }
        copilotMsg = result.message;
      }
    } catch {
      copilotMsg = {
        id: createId(),
        sender: "copilot",
        timestamp: new Date().toISOString(),
        text: "I couldn't calculate that from the saved records just now. Your data was not changed. Try again or open the related section to review it.",
        followUps: ["Where did my money go this month?", "How much money is available?"],
      };
    } finally {
      setThinking(false);
    }

    setMessages((prev) => [...prev, copilotMsg]);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  const handleAction = (card: CopilotActionCard) => {
    if (card.route) {
      router.push(card.route as any);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[s.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Top Header */}
      <View style={s.header}>
        <Pressable
          style={s.backBtn}
          onPress={() => safeGoBack("/finance-more")}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        <View style={s.headerTitleWrap}>
          <View style={s.botAvatarMini}>
            <Ionicons name="chatbubble-ellipses" size={16} color={colors.green} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={s.titleRow}>
              <Text style={s.headerTitle} numberOfLines={1}>Money Coach</Text>
              <Pressable
                style={s.localBadge}
                onPress={() => router.push("/settings" as any)}
                accessibilityRole="button"
                accessibilityLabel="Configure Gemini AI settings"
              >
                <Text style={s.localBadgeText}>
                  {thinking
                    ? "THINKING..."
                    : providerMode === "gemini_live"
                    ? geminiSource === "personal_key"
                      ? "GEMINI KEY"
                      : "GEMINI CLOUD"
                    : "ON-DEVICE"}
                </Text>
              </Pressable>
            </View>
            <Text style={s.headerSubtitle} numberOfLines={1}>
              {providerMode === "gemini_live"
                ? `${activeModel} · Minimized context`
                : "Verified local ledger · Tap badge to connect Gemini"}
            </Text>
          </View>
        </View>

        <Pressable
          style={s.clearBtn}
          onPress={() => {
            lastInteractionIdRef.current = null;
            setMessages([
              {
                id: createId(),
                sender: "copilot",
                timestamp: new Date().toISOString(),
                text: "Chat cleared. What financial question can I help you calculate?",
                followUps: [
                  "How much can I spend this week?",
                  "Where did my money go this month?",
                  "Can I afford a ₹15,000 phone?",
                ],
              },
            ]);
          }}
          accessibilityRole="button"
          accessibilityLabel="Reset Conversation"
        >
          <Ionicons name="trash-outline" size={18} color={colors.secondary} />
        </Pressable>
      </View>

      {/* Quick Prompts Carousel */}
      {messages.length === 1 ? <View style={s.quickPromptsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.quickPromptsScroll}
        >
          {QUICK_PROMPTS.map((p, idx) => (
            <Pressable
              key={p.query}
              style={s.promptPill}
              onPress={() => handleSend(p.query)}
              accessibilityRole="button"
              accessibilityLabel={p.label}
            >
              <Text style={s.promptPillText}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View> : null}

      {/* Messages Stream */}
      <ScrollView
        ref={scrollViewRef}
        style={s.messagesScroll}
        contentContainerStyle={s.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m) => (
          <View
            key={m.id}
            style={[
              s.messageWrapper,
              m.sender === "user" ? s.userWrapper : s.copilotWrapper,
            ]}
          >
            {m.sender === "copilot" && (
              <View style={s.botAvatar}>
                <Ionicons name="hardware-chip-outline" size={18} color={colors.green} />
              </View>
            )}

            <View
              style={[
                s.bubble,
                m.sender === "user" ? s.userBubble : s.copilotBubble,
              ]}
            >
              <Text
                style={[
                  s.messageText,
                  m.sender === "user" ? s.userMessageText : s.copilotMessageText,
                ]}
              >
                {m.sender === "copilot" ? renderMessageText(m.text) : m.text}
              </Text>

              {/* The Numbers Behind This Answer (Metrics Grid) */}
              {m.metrics && m.metrics.length > 0 && (
                <View style={s.metricsBox}>
                  <Text style={s.metricsTitle}>THE NUMBERS BEHIND THIS ANSWER</Text>
                  <View style={s.metricsGrid}>
                    {m.metrics.map((met, i) => {
                      const colorVal =
                        met.color === "green"
                          ? colors.green
                          : met.color === "blue"
                          ? colors.primary
                          : met.color === "rose"
                          ? colors.rose
                          : met.color === "purple"
                          ? "#A855F7"
                          : colors.gold;

                      return (
                        <View key={i} style={s.metricCard}>
                          <Text style={s.metricLabel}>{met.label}</Text>
                          <Text style={[s.metricValue, { color: colorVal }]}>
                            {met.value}
                          </Text>
                          {met.detail && (
                            <Text style={s.metricDetail}>{met.detail}</Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Actionable In-Chat Card */}
              {m.actionCard && (
                <Pressable
                  style={s.actionCard}
                  onPress={() => handleAction(m.actionCard!)}
                  accessibilityRole="button"
                  accessibilityLabel={m.actionCard.actionLabel}
                >
                  <View style={s.actionCardHeaderRow}>
                    <View style={s.actionCardIconWrap}>
                      <Ionicons
                        name={
                          m.actionCard.type === "create_goal"
                            ? "flag"
                            : m.actionCard.type === "deposit_savings"
                            ? "shield-checkmark"
                            : m.actionCard.type === "view_investments"
                            ? "trending-up"
                            : m.actionCard.type === "view_bills"
                            ? "repeat"
                            : "pie-chart"
                        }
                        size={20}
                        color={colors.green}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.actionCardTitle} numberOfLines={2}>{m.actionCard.title}</Text>
                      <Text style={s.actionCardSub} numberOfLines={2}>{m.actionCard.subtitle}</Text>
                    </View>
                  </View>
                  <View style={s.actionCardBtn}>
                    <Text style={s.actionCardBtnText} numberOfLines={1}>{m.actionCard.actionLabel}</Text>
                    <Ionicons name="arrow-forward" size={14} color={colors.onPrimary} />
                  </View>
                </Pressable>
              )}

              {/* Follow-up suggestions */}
              {m.followUps && m.followUps.length > 0 && (
                <View style={s.followUpContainer}>
                  <Text style={s.followUpHeader}>SUGGESTED INQUIRIES</Text>
                  <View style={s.followUpRow}>
                    {m.followUps.map((f, fi) => (
                      <Pressable
                        key={fi}
                        style={s.followUpPill}
                        onPress={() => handleSend(f)}
                        accessibilityRole="button"
                        accessibilityLabel={f}
                      >
                        <Text style={s.followUpPillText}>{f}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Input Capsule */}
      <View style={[s.inputContainer, { paddingBottom: Math.max(14, insets.bottom + 8) }]}>
        <View style={s.inputCapsule}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={20}
            color={colors.secondary}
            style={{ marginLeft: 12, marginRight: 8 }}
          />
          <TextInput
            style={s.textInput}
            value={input}
            onChangeText={(value) => { inputValue.current = value; setInput(value); }}
            placeholder="Ask anything about your money..."
            placeholderTextColor={colors.secondary}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
            maxLength={500}
            accessibilityLabel="Ask Money Coach a question"
          />
          <Pressable
            style={[s.sendBtn, !input.trim() && s.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!input.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send Question"
          >
            <Ionicons name="arrow-up" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function renderMessageText(text: string) {
  return text.split(/(\*\*[\s\S]*?\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <Text key={`bold_${index}`} style={{ fontWeight: "800" }}>{part.slice(2, -2)}</Text>;
    }
    return part;
  });
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitleWrap: {
      flex: 1,
      minWidth: 0,
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 10,
      gap: 10,
    },
    botAvatarMini: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.4)",
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.3,
    },
    localBadge: { borderRadius: 6, paddingHorizontal: 5, paddingVertical: 3, backgroundColor: `${colors.green}1D`, borderWidth: 1, borderColor: `${colors.green}55` },
    localBadgeText: { color: colors.green, fontSize: 7, fontWeight: "900", letterSpacing: 0.5 },
    headerSubtitle: {
      fontSize: 10,
      color: colors.secondary,
      fontWeight: "600",
      letterSpacing: 0.2,
      marginTop: 1,
    },
    clearBtn: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    quickPromptsContainer: {
      backgroundColor: colors.background,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    quickPromptsScroll: {
      paddingHorizontal: 16,
      gap: 8,
    },
    promptPill: {
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    promptPillText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.text,
    },
    messagesScroll: {
      flex: 1,
    },
    messagesContent: {
      padding: 16,
      gap: 16,
    },
    messageWrapper: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
    },
    userWrapper: {
      justifyContent: "flex-end",
    },
    copilotWrapper: {
      justifyContent: "flex-start",
    },
    botAvatar: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      marginTop: 2,
    },
    bubble: {
      maxWidth: "85%",
      borderRadius: 18,
      padding: 14,
    },
    userBubble: {
      backgroundColor: "rgba(16, 185, 129, 0.18)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.4)",
      borderBottomRightRadius: 4,
    },
    copilotBubble: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderBottomLeftRadius: 4,
      flex: 1,
    },
    messageText: {
      fontSize: 14,
      lineHeight: 21,
    },
    userMessageText: {
      color: colors.text,
      fontWeight: "600",
    },
    copilotMessageText: {
      color: colors.text,
    },
    metricsBox: {
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    metricsTitle: {
      fontSize: 9,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 1,
      marginBottom: 8,
    },
    metricsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    metricCard: {
      backgroundColor: colors.cardElevated,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      minWidth: "45%",
      flex: 1,
    },
    metricLabel: {
      fontSize: 10,
      color: colors.secondary,
      fontWeight: "600",
    },
    metricValue: {
      fontSize: 15,
      fontWeight: "900",
      marginTop: 2,
    },
    metricDetail: {
      fontSize: 9,
      color: colors.secondary,
      marginTop: 1,
    },
    actionCard: {
      marginTop: 12,
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      borderRadius: 14,
      padding: 12,
      gap: 10,
    },
    actionCardHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    actionCardIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    actionCardTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    actionCardSub: {
      fontSize: 10,
      color: colors.secondary,
      marginTop: 2,
    },
    actionCardBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.green,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      gap: 6,
      alignSelf: "flex-end",
    },
    actionCardBtnText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.onPrimary,
    },
    followUpContainer: {
      marginTop: 12,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    followUpHeader: {
      fontSize: 8,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.8,
      marginBottom: 6,
    },
    followUpRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    followUpPill: {
      backgroundColor: colors.cardElevated,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    followUpPillText: {
      fontSize: 11,
      color: colors.secondary,
      fontWeight: "600",
    },
    inputContainer: {
      paddingHorizontal: 16,
      paddingTop: 8,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    inputCapsule: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 4,
      paddingRight: 6,
    },
    textInput: {
      flex: 1,
      fontSize: 14,
      color: colors.text,
      paddingVertical: 8,
    },
    sendBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
    },
    sendBtnDisabled: {
      backgroundColor: colors.track,
    },
  });
}

