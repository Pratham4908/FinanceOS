import React, { useMemo, useState } from "react";
import {
  Alert,
  Modal,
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
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatCompactINR, formatCurrency, formatDateIndian } from "@/lib/finance";
import { useFinanceStore, RecurringRule } from "@/lib/store";

interface UpcomingItem {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  daysRemaining: number;
  hoursRemaining?: number;
  category: "emi" | "sip" | "card" | "utility";
  tag1: string; // e.g. "Account ending 4264", "Folio 19767045"
  tag2: string; // e.g. "Axis Bank Ltd, Axis", "REGULAR SIP"
  reminderActive: boolean;
  accountId?: string;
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
  const [accountTag, setAccountTag] = useState("");
  const [bankTag, setBankTag] = useState("");
  const [dueDays, setDueDays] = useState("5");

  // Local reminders toggle map
  const [reminderMap, setReminderMap] = useState<Record<string, boolean>>({
    "up-1": true,
    "up-2": true,
    "up-3": true,
    "up-4": true,
    "up-5": true,
  });

  // Built items: Merge recurring rules with structured demo schedule
  const items: UpcomingItem[] = useMemo(() => {
    const list: UpcomingItem[] = [
      {
        id: "up-1",
        title: "Loan EMI Payment",
        amount: 14240,
        dueDate: "2026-11-05T00:00:00.000Z",
        daysRemaining: 0,
        hoursRemaining: 8,
        category: "emi",
        tag1: "Account ending 4264",
        tag2: "Axis Bank Ltd, Axis",
        reminderActive: reminderMap["up-1"] ?? true,
      },
      {
        id: "up-2",
        title: "SIP Due",
        amount: 5000,
        dueDate: "2026-11-05T00:00:00.000Z",
        daysRemaining: 0,
        hoursRemaining: 8,
        category: "sip",
        tag1: "Folio 19767045",
        tag2: "REGULAR SIP",
        reminderActive: reminderMap["up-2"] ?? true,
      },
      {
        id: "up-3",
        title: "SIP Due",
        amount: 10000,
        dueDate: "2026-11-05T00:00:00.000Z",
        daysRemaining: 0,
        hoursRemaining: 8,
        category: "sip",
        tag1: "Folio 3073403445",
        tag2: "Regular SIP",
        reminderActive: reminderMap["up-3"] ?? true,
      },
      {
        id: "up-4",
        title: "Loan EMI Payment",
        amount: 3000,
        dueDate: "2026-11-10T00:00:00.000Z",
        daysRemaining: 5,
        category: "emi",
        tag1: "Account ending 4264",
        tag2: "Axis Bank Ltd, Axis",
        reminderActive: reminderMap["up-4"] ?? true,
      },
      {
        id: "up-5",
        title: "Credit Card Payment",
        amount: 8500,
        dueDate: "2026-11-13T00:00:00.000Z",
        daysRemaining: 8,
        category: "card",
        tag1: "Card ending 9012",
        tag2: "HDFC Bank Regalia",
        reminderActive: reminderMap["up-5"] ?? true,
      },
    ];

    // Also include user-defined recurring items
    recurring.forEach((r, idx) => {
      list.push({
        id: r.id,
        title: r.name || "Recurring Payment",
        amount: r.amount,
        dueDate: r.nextRun || new Date(Date.now() + (idx + 2) * 86400000).toISOString(),
        daysRemaining: idx + 3,
        category: r.category.toLowerCase().includes("loan") ? "emi" : r.category.toLowerCase().includes("sip") ? "sip" : "utility",
        tag1: `Account: ${accounts.find((a) => a.id === r.accountId)?.name || "Primary"}`,
        tag2: r.frequency.toUpperCase(),
        reminderActive: reminderMap[r.id] ?? true,
      });
    });

    return list.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [recurring, accounts, reminderMap]);

  // Cash flow summary
  const summary = useMemo(() => {
    const next7Days = items
      .filter((i) => i.daysRemaining <= 7)
      .reduce((sum, i) => sum + i.amount, 0);
    const next30Days = items.reduce((sum, i) => sum + i.amount, 0);
    return { next7Days, next30Days };
  }, [items]);

  const toggleReminder = (id: string) => {
    setReminderMap((prev) => {
      const next = !prev[id];
      return { ...prev, [id]: next };
    });
  };

  const handleAddNewPayment = () => {
    const num = parseFloat(amount);
    if (!title.trim() || isNaN(num) || num <= 0) {
      Alert.alert("Invalid Input", "Please enter a valid title and payment amount.");
      return;
    }
    const days = parseInt(dueDays, 10) || 5;
    const dueDate = new Date(Date.now() + days * 86400000).toISOString();

    addRecurring({
      id: "rec-" + Date.now(),
      name: title.trim(),
      amount: num,
      category: category === "emi" ? "Loan EMI" : category === "sip" ? "Investments" : "Bills",
      type: "expense",
      frequency: "monthly",
      accountId: accounts[0]?.id || "a1",
      nextRun: dueDate,
      active: true,
    });

    setShowAddModal(false);
    setTitle("");
    setAmount("");
    setAccountTag("");
    setBankTag("");
    Alert.alert("Payment Scheduled", `Reminder set for ${title} due in ${days} days.`);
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
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>

          <Text style={s.headerTitle}>Upcoming Payments</Text>

          <Pressable
            style={s.infoBtn}
            onPress={() => setShowRemindersModal(true)}
            accessibilityRole="button"
            accessibilityLabel="About Reminders"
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
              {items.filter((i) => i.daysRemaining <= 7).length} payments due this week
            </Text>
          </View>

          <View style={s.forecastCard}>
            <Text style={s.forecastLabel}>NEXT 30 DAYS OUTFLOW</Text>
            <Text style={[s.forecastValue, { color: colors.gold }]}>
              {formatCurrency(summary.next30Days, hideBalances)}
            </Text>
            <Text style={s.forecastSub}>
              {items.length} total scheduled payments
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
          <Ionicons name="add-circle" size={18} color="#000" />
          <Text style={s.addBtnText}>Schedule Payment Reminder</Text>
        </Pressable>

        {/* Payments List */}
        <View style={s.cardsStack}>
          {items.map((item) => {
            const isUrgent = item.daysRemaining === 0 || (item.hoursRemaining !== undefined && item.hoursRemaining <= 24);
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
                      {item.hoursRemaining !== undefined
                        ? `Due in ${item.hoursRemaining} hr (s)`
                        : `Due in ${item.daysRemaining} Days`}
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

                  {/* Bell Reminder Toggle */}
                  <Pressable
                    style={[
                      s.bellToggle,
                      item.reminderActive && s.bellToggleActive,
                    ]}
                    onPress={() => toggleReminder(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Toggle reminder for ${item.title}`}
                  >
                    <Ionicons
                      name={item.reminderActive ? "notifications" : "notifications-off-outline"}
                      size={18}
                      color={item.reminderActive ? "#38BDF8" : colors.muted}
                    />
                  </Pressable>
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

            <Text style={s.modalHeading}>Introducing Reminders</Text>

            <Text style={s.modalSubheading}>
              Get notified about upcoming payouts with Reminders
            </Text>

            <Text style={s.modalBody}>
              This helps you in automatically keeping track of upcoming SIP Payments, Loan EMI bills, Credit Card Payouts and much more.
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
            />

            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 15000"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={s.inputLabel}>DUE IN (DAYS)</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 5"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              value={dueDays}
              onChangeText={setDueDays}
            />

            <Pressable style={s.sheetSaveBtn} onPress={handleAddNewPayment}>
              <Text style={s.sheetSaveBtnText}>Set Payment Reminder</Text>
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
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.3,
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
      color: "#000",
    },
    cardsStack: {
      gap: 12,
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
      backgroundColor: "rgba(255,255,255,0.05)",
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
      backgroundColor: "rgba(255, 255, 255, 0.04)",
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
    sheetSaveBtnText: {
      fontSize: 14,
      fontWeight: "800",
      color: "#000",
    },
  });
}
