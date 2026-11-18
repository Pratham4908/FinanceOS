import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  answerFinancialQuery,
  COPILOT_SUGGESTION_CHIPS,
  CopilotMessage,
  FinancialContext,
} from "../lib/copilotAssistant";

interface FinancialCopilotDrawerProps {
  visible: boolean;
  onClose: () => void;
  context?: Partial<FinancialContext>;
}

export const FinancialCopilotDrawer: React.FC<FinancialCopilotDrawerProps> = ({
  visible,
  onClose,
  context,
}) => {
  const fullContext: FinancialContext = {
    cashBalance: context?.cashBalance ?? 0,
    monthlyIncome: context?.monthlyIncome ?? 0,
    monthlyExpenses: context?.monthlyExpenses ?? 0,
    foodSpend: context?.foodSpend ?? 0,
    shoppingSpend: context?.shoppingSpend ?? 0,
    largestExpense: context?.largestExpense ?? { merchant: "", amount: 0 },
    savingsRate: context?.savingsRate ?? 0,
    wellnessScore: context?.wellnessScore ?? 0,
    accountsCount: context?.accountsCount ?? 0,
    monthlyIncomeCount: context?.monthlyIncomeCount ?? 0,
    monthlyExpenseCount: context?.monthlyExpenseCount ?? 0,
  };

  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "initial",
      sender: "copilot",
      text: "I can calculate answers from records saved in this app. I don't connect to your bank or use an external AI service.",
      timestamp: "Now",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const scrollViewRef = useRef<ScrollView>(null);

  const handleSendMessage = (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}

    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    };

    const copilotReply = answerFinancialQuery(query, fullContext);

    setMessages((prev) => [...prev, userMsg, copilotReply]);
    setInputText("");

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const handleSuggestedAction = (actionKey: string) => {
    const routes: Record<string, string> = {
      transactions: "/transactions",
      goals: "/goals",
      health: "/health",
      investments: "/investments",
    };
    const route = routes[actionKey];
    if (route) router.push(route as any);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="sparkles" size={20} color="#34D399" />
              </View>
              <View>
                <Text style={styles.title}>MONEY ASSISTANT</Text>
                <Text style={styles.subtitle}>Calculations from records saved in this app</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Quick Prompt Suggestion Chips */}
          <View style={styles.suggestionsContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {COPILOT_SUGGESTION_CHIPS.map((chip, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => handleSendMessage(chip)}
                  style={({ pressed }) => [
                    styles.chip,
                    pressed && { backgroundColor: "rgba(52, 211, 153, 0.2)" },
                  ]}
                >
                  <Ionicons name="flash-outline" size={11} color="#34D399" />
                  <Text style={styles.chipText}>{chip}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Chat Messages Stream */}
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.messagesList}
          >
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.messageRow,
                    isUser ? styles.messageRowUser : styles.messageRowCopilot,
                  ]}
                >
                  {!isUser && (
                    <View style={styles.botAvatar}>
                      <Ionicons name="sparkles" size={13} color="#34D399" />
                    </View>
                  )}

                  <View
                    style={[
                      styles.messageBubble,
                      isUser ? styles.bubbleUser : styles.bubbleCopilot,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,
                        isUser ? styles.messageTextUser : styles.messageTextCopilot,
                      ]}
                    >
                      {msg.text}
                    </Text>
                    <Text style={styles.timestampText}>{msg.timestamp}</Text>

                    {msg.suggestedAction && (
                      <View style={styles.actionBtnBox}>
                        <Pressable
                          style={styles.actionBtn}
                          onPress={() => handleSuggestedAction(msg.suggestedAction!.actionKey)}
                          accessibilityRole="button"
                          accessibilityLabel={msg.suggestedAction.label}
                        >
                          <Text style={styles.actionBtnText}>{msg.suggestedAction.label} →</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}

          </ScrollView>

          {/* Input Bar */}
          <View style={styles.inputBar}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about records saved in this app"
              placeholderTextColor="#64748B"
              style={styles.textInput}
              onSubmitEditing={() => handleSendMessage()}
              returnKeyType="send"
            />

            <Pressable
              disabled
              accessibilityRole="button"
              accessibilityLabel="Voice input unavailable"
              accessibilityState={{ disabled: true }}
              style={[styles.voiceBtn, styles.voiceBtnUnavailable]}
            >
              <Ionicons
                name="mic-off-outline"
                size={18}
                color="#64748B"
              />
            </Pressable>

            <Pressable
              onPress={() => handleSendMessage()}
              disabled={!inputText.trim()}
              style={[
                styles.sendBtn,
                inputText.trim().length > 0 && styles.sendBtnActive,
              ]}
            >
              <Ionicons name="arrow-up" size={18} color="#000000" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#0A0E17",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: "85%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 36 : 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(52, 211, 153, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionsContainer: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  chipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#CBD5E1",
  },
  messagesList: {
    paddingVertical: 14,
    gap: 12,
  },
  messageRow: {
    flexDirection: "row",
    gap: 8,
    maxWidth: "88%",
  },
  messageRowUser: {
    alignSelf: "flex-end",
  },
  messageRowCopilot: {
    alignSelf: "flex-start",
  },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  messageBubble: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: "#10B981",
    borderBottomRightRadius: 4,
  },
  bubbleCopilot: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 13,
    lineHeight: 19,
  },
  messageTextUser: {
    color: "#000000",
    fontWeight: "700",
  },
  messageTextCopilot: {
    color: "#F8FAFC",
  },
  timestampText: {
    fontSize: 9,
    color: "rgba(255, 255, 255, 0.4)",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  actionBtnBox: {
    marginTop: 8,
    alignSelf: "flex-start",
  },
  actionBtn: {
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    borderWidth: 1,
    borderColor: "#34D399",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#34D399",
  },
  listeningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(244, 63, 94, 0.1)",
    padding: 10,
    borderRadius: 10,
    alignSelf: "center",
  },
  voicePulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F43F5E",
  },
  listeningText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F87171",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#111827",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  textInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    paddingVertical: 8,
  },
  voiceBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  voiceBtnUnavailable: {
    opacity: 0.55,
  },
  voiceBtnActive: {
    backgroundColor: "#F43F5E",
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#64748B",
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnActive: {
    backgroundColor: "#34D399",
  },
});

