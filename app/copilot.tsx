import React, { useState, useRef, useEffect, useMemo } from "react";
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
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors as defaultColors, useTheme, ThemeColors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";
import {
  processFinancialQuery,
  CopilotMessage,
  CopilotActionCard,
  MetricDetail,
} from "@/lib/copilotEngine";

const QUICK_PROMPTS = [
  { label: "💳 Spend this week?", query: "How much can I spend this week?" },
  { label: "📊 Where did money go?", query: "Where did my money go this month?" },
  { label: "📱 Afford ₹15k phone?", query: "Can I afford a ₹15,000 phone?" },
  { label: "💰 Save ₹2,000?", query: "How can I save ₹2,000 next month?" },
  { label: "📈 Explain investments", query: "Explain my investments in simple English." },
  { label: "🛡️ Emergency Fund?", query: "Do I have an emergency fund?" },
  { label: "📅 Upcoming bills", query: "What are my upcoming bills?" },
  { label: "🏛️ Net worth breakdown", query: "What is my net worth?" },
];

export default function CopilotScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const store = useFinanceStore();
  const scrollViewRef = useRef<ScrollView>(null);

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "initial_greeting",
      sender: "copilot",
      timestamp: new Date().toISOString(),
      text: "Hello, I'm Bucky! 🤖 I can calculate answers from the financial records saved in this app.\n\n" +
        "I don't connect to your bank or use an external AI service. Ask about saved transactions, budgets, or goals. " +
        "If information is missing from your ledger, the result may be incomplete.",
      followUps: [
        "How much can I spend this week?",
        "Where did my money go this month?",
        "Can I afford a ₹15,000 phone?",
        "Explain my investments in simple English.",
      ],
    },
  ]);

  const handleSend = (queryToSend?: string) => {
    const text = (queryToSend || input).trim();
    if (!text) return;

    const userMsg: CopilotMessage = {
      id: `user_${Date.now()}`,
      sender: "user",
      timestamp: new Date().toISOString(),
      text,
    };

    const copilotMsg = processFinancialQuery(text, store);

    setMessages((prev) => [...prev, userMsg, copilotMsg]);
    setInput("");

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
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        <View style={s.headerTitleWrap}>
          <View style={s.botAvatarMini}>
            <Ionicons name="chatbubble-ellipses" size={16} color={colors.green} />
          </View>
          <View>
            <View style={s.titleRow}>
              <Text style={s.headerTitle}>Bucky · Money Assistant</Text>
              <View style={s.onlineDot} />
            </View>
            <Text style={s.headerSubtitle}>Calculations from your saved ledger</Text>
          </View>
        </View>

        <Pressable
          style={s.clearBtn}
          onPress={() => {
            setMessages([
              {
                id: `reset_${Date.now()}`,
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
      <View style={s.quickPromptsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.quickPromptsScroll}
        >
          {QUICK_PROMPTS.map((p, idx) => (
            <Pressable
              key={idx}
              style={s.promptPill}
              onPress={() => handleSend(p.query)}
              accessibilityRole="button"
              accessibilityLabel={p.label}
            >
              <Text style={s.promptPillText}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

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
                {m.text}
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
                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <Text style={s.actionCardTitle}>{m.actionCard.title}</Text>
                    <Text style={s.actionCardSub}>{m.actionCard.subtitle}</Text>
                  </View>
                  <View style={s.actionCardBtn}>
                    <Text style={s.actionCardBtnText}>{m.actionCard.actionLabel}</Text>
                    <Ionicons name="arrow-forward" size={14} color="#000" />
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
      <View style={[s.inputContainer, { paddingBottom: Math.max(14, insets.bottom) }]}>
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
            onChangeText={setInput}
            placeholder="Ask anything about your money..."
            placeholderTextColor={colors.secondary}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />
          <Pressable
            style={[s.sendBtn, !input.trim() && s.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!input.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send Question"
          >
            <Ionicons name="arrow-up" size={18} color="#000" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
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
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitleWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 12,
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
      gap: 6,
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.3,
    },
    onlineDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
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
      borderBottomColor: "rgba(255, 255, 255, 0.04)",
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
      borderTopColor: "rgba(255, 255, 255, 0.08)",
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
      backgroundColor: "rgba(0, 0, 0, 0.25)",
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.06)",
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
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      borderRadius: 14,
      padding: 10,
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
      backgroundColor: colors.green,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      gap: 4,
    },
    actionCardBtnText: {
      fontSize: 11,
      fontWeight: "800",
      color: "#000",
    },
    followUpContainer: {
      marginTop: 12,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.06)",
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
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.08)",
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
      backgroundColor: "rgba(255, 255, 255, 0.1)",
    },
  });
}

