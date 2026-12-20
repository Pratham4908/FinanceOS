import React, { useMemo, useState } from "react";
import {
  Modal,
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
import { formatCompactINR, formatCurrency, formatDateIndian } from "@/lib/finance";
import { createId } from "@/lib/id";
import { showAlert } from "@/lib/dialog";
import { useFinanceStore } from "@/lib/store";

interface UpcomingItem {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  daysRemaining: number;
  category: "emi" | "sip" | "card" | "utility";
  tag1: string;
  tag2: string;
}

export default function UpcomingPaymentsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { recurring, accounts, hideBalances, addRecurring } = useFinanceStore();

  const [showRemindersModal, setShowRemindersModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // New item form state
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<"emi" | "sip" | "card" | "utility">("emi");
  const [dueDays, setDueDays] = useState("5");
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || "");

  React.useEffect(() => {
    if (accounts.length > 0 && !accounts.some((a) => a.id === selectedAccountId)) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const items: UpcomingItem[] = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return recurring
      .filter((rule) => rule.active && rule.type === "expense" && Number.isFinite(new Date(rule.nextRun).getTime()))
      .map((rule) => {
        const due = new Date(rule.nextRun);
        const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
        const daysRemaining = Math.round((dueDay.getTime() - today.getTime()) / 86400000);
        const category: UpcomingItem["category"] = /loan|emi/i.test(`${rule.name} ${rule.category}`) ? "emi" : /sip|investment/i.test(`${rule.name} ${rule.category}`) ? "sip" : /card|credit/i.test(`${rule.name} ${rule.category}`) ? "card" : "utility";
        const accountName = accounts.find((account) => account.id === rule.accountId)?.name || "Account not assigned";
        return { id: rule.id, title: rule.name || "Recurring payment", amount: rule.amount, dueDate: rule.nextRun, daysRemaining, category, tag1: accountName, tag2: rule.frequency.toUpperCase() };
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [recurring, accounts]);

  // Cash flow summary
  const summary = useMemo(() => {
    const overdueCount = items.filter((i) => i.daysRemaining < 0).length;
    const overdueTotal = items
      .filter((i) => i.daysRemaining < 0)
      .reduce((sum, i) => sum + i.amount, 0);
    const next7Days = items
      .filter((i) => i.daysRemaining >= 0 && i.daysRemaining <= 7)
      .reduce((sum, i) => sum + i.amount, 0);
    const next30Days = items.filter((i) => i.daysRemaining >= 0 && i.daysRemaining <= 30).reduce((sum, i) => sum + i.amount, 0);
    return { next7Days, next30Days, overdueCount, overdueTotal };
  }, [items]);

  const handleAddNewPayment = () => {
    const num = Number(amount.trim());
    const days = Number(dueDays.trim());
    if (!title.trim() || !Number.isFinite(num) || num <= 0 || num > 1_000_000_000) {
      showAlert("Invalid Input", "Please enter a valid title and payment amount.");
      return;
    }
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      showAlert("Invalid Due Date", "Enter a whole number from 1 to 365 days.");
      return;
    }
    const targetAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
    if (!targetAccount) {
      showAlert("No Account", "Add an account before scheduling a payment.");
      return;
    }
    const dueDate = new Date(Date.now() + days * 86400000).toISOString();

    addRecurring({
      id: createId(),
      name: title.trim(),
      amount: num,
      category: category === "emi" ? "Loan EMI" : category === "sip" ? "Investments" : category === "card" ? "Credit Card" : "Bills",
      type: "expense",
      frequency: "monthly",
      accountId: targetAccount.id,
      nextRun: dueDate,
      active: true,
    });

    setShowAddModal(false);
    setTitle("");
    setAmount("");
    setDueDays("5");
    showAlert("Payment Saved", `Saved “${title.trim()}” on ${targetAccount.name} as a recurring entry. Push notifications are not configured.`);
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
        {/* Top Header */}
        <View style={s.header}>
          <Pressable
            style={s.backBtn}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)/home");
              }
            }}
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
            Upcoming Payments
          </Text>

          <Pressable
            style={s.infoBtn}
            onPress={() => setShowRemindersModal(true)}
            accessibilityRole="button"
            accessibilityLabel="About payment schedules"
          >
            <Ionicons name="information-circle-outline" size={24} color={colors.text} />
          </Pressable>
        </View>

        {/* Cashflow Outflow Forecast Pill Cards */}
        <View style={s.forecastRow}>
          <View style={s.forecastCard}>
            <Text style={s.forecastLabel}>NEXT 7 DAYS OUTFLOW</Text>
            <Text style={s.forecastValue}>
              {formatCurrency(summary.next7Days, hideBalances)}
            </Text>
            <Text style={s.forecastSub}>
              {items.filter((i) => i.daysRemaining >= 0 && i.daysRemaining <= 7).length} due this week
              {summary.overdueCount > 0 ? ` · ${summary.overdueCount} overdue (${formatCurrency(summary.overdueTotal, hideBalances)})` : ""}
            </Text>
          </View>

          <View style={s.forecastCard}>
            <Text style={s.forecastLabel}>NEXT 30 DAYS OUTFLOW</Text>
            <Text style={[s.forecastValue, { color: colors.gold }]}>
              {formatCurrency(summary.next30Days, hideBalances)}
            </Text>
            <Text style={s.forecastSub}>
              {items.filter((i) => i.daysRemaining >= 0 && i.daysRemaining <= 30).length} payments in the next 30 days
            </Text>
          </View>
        </View>

        {/* Quick Add Button */}
        <Pressable
          style={s.addBtn}
          onPress={() => setShowAddModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Add New Upcoming Payment"
        >
          <Ionicons name="add-circle" size={18} color={colors.onPrimary} />
          <Text style={s.addBtnText}>Add a recurring payment</Text>
        </Pressable>

        {/* Payments List */}
        <View style={s.cardsStack}>
          {items.length === 0 && <Text style={s.emptyState}>No upcoming recurring expenses are recorded. Add one to see it here.</Text>}
          {items.map((item) => {
            const isUrgent = item.daysRemaining <= 0;
            const isMedium = item.daysRemaining > 0 && item.daysRemaining <= 5;

            return (
              <View key={item.id} style={s.paymentCard}>
                {/* Header row: badge and date */}
                <View style={s.cardTopRow}>
                  <View
                    style={[
                      s.urgencyBadge,
                      isUrgent
                        ? s.urgencyUrgent
                        : isMedium
                        ? s.urgencyMedium
                        : s.urgencyNormal,
                    ]}
                  >
                    <Ionicons
                      name={isUrgent ? "alert-circle" : "time-outline"}
                      size={12}
                      color={isUrgent ? "#F43F5E" : isMedium ? "#F59E0B" : "#38BDF8"}
                    />
                    <Text
                      style={[
                        s.urgencyText,
                        {
                          color: isUrgent
                            ? "#F43F5E"
                            : isMedium
                            ? "#F59E0B"
                            : "#38BDF8",
                        },
                      ]}
                    >
                      {item.daysRemaining < 0
                        ? `Overdue by ${Math.abs(item.daysRemaining)} day${Math.abs(item.daysRemaining) === 1 ? "" : "s"}`
                        : item.daysRemaining === 0 ? "Due today" : `Due in ${item.daysRemaining} day${item.daysRemaining === 1 ? "" : "s"}`}
                    </Text>
                  </View>

                  <Text style={s.dueMonthSub}>
                    {formatDateIndian(item.dueDate)}
                  </Text>
                </View>

                {/* Title & Amount Row */}
                <View style={s.titleAmountRow}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={s.paymentTitle}>{item.title}</Text>
                    <Text style={s.paymentAmount}>
                      {hideBalances
                        ? "₹ ••••••"
                        : formatCompactINR(item.amount)}
                    </Text>
                  </View>

                </View>

                {/* Tags Row */}
                <View style={s.tagsRow}>
                  <View style={s.tagPillBlue}>
                    <Ionicons name="calendar-outline" size={11} color="#38BDF8" />
                    <Text style={s.tagPillBlueText}>
                      Due on {formatDateIndian(item.dueDate)}
                    </Text>
                  </View>

                  <View style={s.tagPillNeutral}>
                    <Ionicons
                      name={
                        item.category === "sip"
                          ? "documents-outline"
                          : "card-outline"
                      }
                      size={11}
                      color={colors.secondary}
                    />
                    <Text style={s.tagPillNeutralText}>{item.tag1}</Text>
                  </View>

                  <View style={s.tagPillNeutral}>
                    <Ionicons
                      name={
                        item.category === "sip"
                          ? "repeat-outline"
                          : "business-outline"
                      }
                      size={11}
                      color={colors.secondary}
                    />
                    <Text style={s.tagPillNeutralText}>{item.tag2}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* "Introducing Reminders" Modal - Image 6 Reference */}
      <Modal
        visible={showRemindersModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemindersModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.reminderModalCard}>
            <Pressable
              style={s.modalCloseBtn}
              onPress={() => setShowRemindersModal(false)}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            <View style={s.modalGraphicBox}>
              <View style={s.modalClockCircle}>
                <Ionicons name="alarm" size={54} color="#38BDF8" />
              </View>
            </View>

            <Text style={s.modalHeading}>About payment schedules</Text>

            <Text style={s.modalSubheading}>
              Entries here are local recurring payment records
            </Text>

            <Text style={s.modalBody}>
              The app shows the next due date and estimated outflow from records you add. It does not scan bank accounts or send push notifications.
            </Text>

            <Pressable
              style={s.modalContinueBtn}
              onPress={() => setShowRemindersModal(false)}
            >
              <Text style={s.modalContinueBtnText}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Schedule Payment Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.sheetCard}>
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>Schedule Upcoming Payment</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>

            <Text style={s.inputLabel}>PAYMENT TITLE</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. HDFC Home Loan EMI or Nippon SIP"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
              maxLength={80}
              accessibilityLabel="Payment title"
            />

            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 15000"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              value={amount}
              onChangeText={(value) => setAmount(value.replace(/[^0-9.]/g, ""))}
              maxLength={12}
              accessibilityLabel="Payment amount in rupees"
            />

            <Text style={s.inputLabel}>DUE IN (DAYS)</Text>
            <TextInput
              style={s.input}
              placeholder="1 to 365"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              value={dueDays}
              maxLength={3}
              onChangeText={(value) => setDueDays(value.replace(/[^0-9]/g, ""))}
              accessibilityLabel="Due in days"
            />

            <Text style={s.inputLabel}>PAYMENT TYPE</Text>
            <View style={s.categoryRow}>
              {(["emi", "sip", "card", "utility"] as const).map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === option }}
                  onPress={() => setCategory(option)}
                  style={[s.categoryOption, category === option && s.categoryOptionActive]}
                >
                  <Text style={[s.categoryOptionText, category === option && s.categoryOptionTextActive]}>{option === "emi" ? "EMI" : option === "sip" ? "SIP" : option === "card" ? "Card" : "Bill"}</Text>
                </Pressable>
              ))}
            </View>

            {accounts.length > 0 && (
              <>
                <Text style={s.inputLabel}>FUNDING ACCOUNT</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {accounts.map((acc) => {
                      const active = (selectedAccountId || accounts[0]?.id) === acc.id;
                      return (
                        <Pressable
                          key={acc.id}
                          onPress={() => setSelectedAccountId(acc.id)}
                          style={[s.categoryOption, active && s.categoryOptionActive, { paddingHorizontal: 12 }]}
                        >
                          <Text style={[s.categoryOptionText, active && s.categoryOptionTextActive]}>
                            {acc.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </>
            )}

            <Pressable accessibilityRole="button" accessibilityState={{ disabled: accounts.length === 0 }} style={[s.sheetSaveBtn, accounts.length === 0 && s.submitDisabled]} onPress={handleAddNewPayment}>
              <Text style={s.sheetSaveBtnText}>Save recurring payment</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 16,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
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
      letterSpacing: -0.3,
      textAlign: "center",
      marginHorizontal: 8,
    },
    infoBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    forecastRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 14,
    },
    forecastCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    forecastLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    forecastValue: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.green,
      marginBottom: 2,
    },
    forecastSub: {
      fontSize: 11,
      color: colors.secondary,
    },
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.primary,
      paddingVertical: 12,
      borderRadius: 12,
      marginBottom: 16,
    },
    addBtnText: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.onPrimary,
    },
    cardsStack: {
      gap: 12,
    },
    emptyState: {
      color: colors.secondary,
      fontSize: 13,
      lineHeight: 20,
      padding: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
    },
    categoryRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    categoryOption: {
      flex: 1,
      minHeight: 38,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    categoryOptionActive: {
      borderColor: colors.primary,
      backgroundColor: `${colors.primary}22`,
    },
    categoryOptionText: {
      color: colors.secondary,
      fontSize: 11,
      fontWeight: "700",
    },
    categoryOptionTextActive: {
      color: colors.primary,
    },
    paymentCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    urgencyBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    urgencyUrgent: {
      backgroundColor: "rgba(244, 63, 94, 0.15)",
    },
    urgencyMedium: {
      backgroundColor: "rgba(245, 158, 11, 0.15)",
    },
    urgencyNormal: {
      backgroundColor: "rgba(56, 189, 248, 0.15)",
    },
    urgencyText: {
      fontSize: 11,
      fontWeight: "800",
    },
    dueMonthSub: {
      fontSize: 11,
      color: colors.muted,
      fontWeight: "600",
    },
    titleAmountRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    paymentTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.secondary,
      marginBottom: 4,
    },
    paymentAmount: {
      fontSize: 24,
      fontWeight: "900",
      color: colors.rose,
      letterSpacing: -0.5,
    },
    bellToggle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.cardElevated,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    bellToggleActive: {
      borderColor: "rgba(56, 189, 248, 0.4)",
      backgroundColor: "rgba(56, 189, 248, 0.12)",
    },
    tagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center",
    },
    tagPillBlue: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderColor: "rgba(56, 189, 248, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    tagPillBlueText: {
      fontSize: 11,
      fontWeight: "700",
      color: "#38BDF8",
    },
    tagPillNeutral: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.cardElevated,
      borderColor: colors.border,
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    tagPillNeutralText: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.secondary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.75)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    reminderModalCard: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: 22,
      padding: 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalCloseBtn: {
      position: "absolute",
      top: 16,
      right: 16,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    modalGraphicBox: {
      marginVertical: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    modalClockCircle: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderWidth: 2,
      borderColor: "#38BDF8",
      alignItems: "center",
      justifyContent: "center",
    },
    modalHeading: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    modalSubheading: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.secondary,
      textAlign: "center",
      marginBottom: 10,
    },
    modalBody: {
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 19,
      marginBottom: 20,
    },
    modalContinueBtn: {
      width: "100%",
      backgroundColor: "#0D9488",
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
    },
    modalContinueBtnText: {
      fontSize: 15,
      fontWeight: "800",
      color: "#FFFFFF",
    },
    sheetCard: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sheetHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    sheetTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 6,
      marginTop: 10,
    },
    input: {
      backgroundColor: colors.backgroundElevated,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    sheetSaveBtn: {
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 20,
    },
    submitDisabled: {
      opacity: 0.5,
    },
    sheetSaveBtnText: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.onPrimary,
    },
  });
}
