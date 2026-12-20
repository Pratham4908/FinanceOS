import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { VoiceLoggerPanel } from "@/components/VoiceTransactionModal";
import { showAlert } from "@/lib/dialog";
import {
  addCustomCategory,
  CustomCategory,
  getCustomCategories,
  removeCustomCategory,
} from "@/lib/categories";
import { formatCurrency } from "@/lib/finance";
import { getTransactionDisplaySign } from "@/lib/transactionFilters";
import { safeGoBack } from "@/lib/navigationBack";
import { useFinanceStore } from "@/lib/store";

export default function VoiceScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { transactions, hideBalances } = useFinanceStore();

  const [tab, setTab] = useState<"capture" | "categories" | "history">("capture");
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatKeywords, setNewCatKeywords] = useState("");

  useEffect(() => {
    void getCustomCategories().then(setCustomCategories);
  }, []);

  const recentVoiceTransactions = useMemo(
    () => transactions.filter((t) => t.source === "voice").slice(0, 20),
    [transactions]
  );

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      const updated = await addCustomCategory({
        name: newCatName,
        kind: "expense",
        keywords: newCatKeywords.split(",").map((k) => k.trim()).filter(Boolean),
      });
      setCustomCategories(updated);
      setNewCatName("");
      setNewCatKeywords("");
    } catch (e: any) {
      showAlert("Could Not Add Category", e?.message || "Invalid category.");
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
            minimumFontScale={0.82}
          >
            Voice Expense Tracker
          </Text>
          <Pressable
            style={s.backBtn}
            onPress={() => router.push("/voice-background" as any)}
            accessibilityRole="button"
            accessibilityLabel="Open background voice and schedules"
          >
            <Ionicons name="radio-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View style={s.tabBar}>
          {(
            [
              { id: "capture", label: "Voice Logger" },
              { id: "categories", label: "Categories" },
              { id: "history", label: `History (${recentVoiceTransactions.length})` },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                style={[s.tabPill, active && s.tabPillActive]}
                onPress={() => setTab(item.id)}
              >
                <Text style={[s.tabPillText, active && s.tabPillTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {tab === "capture" ? (
          <VoiceLoggerPanel />
        ) : tab === "categories" ? (
          <View style={s.card}>
            <Text style={s.cardTitle}>Custom Voice Categories</Text>
            <Text style={s.cardSub}>
              FinanceOS includes 19+ built-in categories across English, Hindi, Hinglish, and Marathi. Add custom categories & trigger keywords below.
            </Text>
            <TextInput
              style={s.input}
              value={newCatName}
              onChangeText={setNewCatName}
              placeholder="Category name (e.g. Pet Care)"
              placeholderTextColor={colors.muted}
            />
            <TextInput
              style={s.input}
              value={newCatKeywords}
              onChangeText={setNewCatKeywords}
              placeholder="Voice keywords comma-separated (e.g. vet, dog food)"
              placeholderTextColor={colors.muted}
            />
            <Pressable style={s.addBtn} onPress={() => void handleAddCategory()}>
              <Text style={s.addBtnText}>Save Custom Category</Text>
            </Pressable>

            {customCategories.length === 0 ? (
              <Text style={s.emptyText}>No custom categories added yet.</Text>
            ) : (
              customCategories.map((cat) => (
                <View key={cat.id} style={s.catRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.catName}>{cat.name}</Text>
                    <Text style={s.catKeys}>Keywords: {cat.keywords.join(", ")}</Text>
                  </View>
                  <Pressable
                    onPress={() => void removeCustomCategory(cat.id).then(setCustomCategories)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.rose} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        ) : (
          <View style={s.card}>
            <Text style={s.cardTitle}>Recent Voice Transactions</Text>
            {recentVoiceTransactions.length === 0 ? (
              <Text style={s.emptyText}>
                No voice transactions saved yet. Tap Voice Logger and speak a transaction to begin.
              </Text>
            ) : (
              recentVoiceTransactions.map((tx) => (
                <View key={tx.id} style={s.txRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.txTitle}>{tx.merchant || tx.category}</Text>
                    <Text style={s.txMeta}>
                      {tx.category}
                      {tx.subcategory ? ` · ${tx.subcategory}` : ""} · {tx.paymentMethod || "UPI"} · {new Date(tx.date).toLocaleDateString()}
                    </Text>
                  </View>
                  {(() => {
                    const txSign = getTransactionDisplaySign(tx);
                    return (
                      <Text
                        style={[
                          s.txAmount,
                          {
                            color:
                              txSign.kind === "income"
                                ? colors.green
                                : txSign.kind === "transfer"
                                ? colors.primary
                                : colors.rose,
                          },
                        ]}
                      >
                        {txSign.prefix}
                        {formatCurrency(tx.amount, hideBalances)}
                      </Text>
                    );
                  })()}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 16 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
    },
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
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      textAlign: "center",
      marginHorizontal: 8,
    },
    tabBar: { flexDirection: "row", gap: 8, marginBottom: 14 },
    tabPill: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },
    tabPillActive: {
      backgroundColor: colors.lightBlue,
      borderColor: colors.primary,
    },
    tabPillText: { fontSize: 12, fontWeight: "700", color: colors.secondary },
    tabPillTextActive: { color: colors.primary, fontWeight: "800" },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 10,
    },
    cardTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
    cardSub: { fontSize: 12.5, color: colors.secondary, lineHeight: 18 },
    input: {
      height: 42,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      color: colors.text,
      fontSize: 13.5,
    },
    addBtn: {
      height: 42,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    addBtnText: { color: colors.onPrimary, fontSize: 13.5, fontWeight: "800" },
    emptyText: { fontSize: 12.5, color: colors.secondary, marginTop: 4 },
    catRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    catName: { fontSize: 14, fontWeight: "800", color: colors.text },
    catKeys: { fontSize: 11.5, color: colors.secondary, marginTop: 2 },
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    txTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
    txMeta: { fontSize: 11.5, color: colors.secondary, marginTop: 2 },
    txAmount: { fontSize: 15, fontWeight: "900" },
  });
}
