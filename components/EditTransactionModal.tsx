import React, { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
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
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { showAlert } from "@/lib/dialog";
import { formatINR } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import {
  buildTransactionEditPatch,
  isTransactionEditable,
  transactionDateInputValue,
} from "@/lib/transactionEditing";
import type { Account, Transaction } from "@/lib/types";

type Props = {
  transaction: Transaction | null;
  accounts: Account[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<Transaction>) => Promise<void>;
};

const paymentMethods = ["UPI", "Debit Card", "Credit Card", "Cash", "NEFT / NetBanking", "IMPS", "Auto-Debit / NACH", "Other"];

export function EditTransactionModal({ transaction, accounts, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const hideBalances = useFinanceStore((s) => s.hideBalances);
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [date, setDate] = useState("");
  const [accountId, setAccountId] = useState("");
  const [destinationAccountId, setDestinationAccountId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!transaction) return;
    setAmount(String(transaction.amount));
    setMerchant(transaction.merchant || "");
    setCategory(transaction.category || "");
    setNote(transaction.note || "");
    setPaymentMethod(transaction.paymentMethod || "");
    setDate(transactionDateInputValue(transaction.date));
    setAccountId(transaction.accountId);
    setDestinationAccountId(transaction.destinationAccountId || "");
  }, [transaction?.id, transaction?.date, transaction?.amount, transaction?.category, transaction?.merchant, transaction?.note, transaction?.paymentMethod, transaction?.accountId, transaction?.destinationAccountId]);

  const submit = async () => {
    if (!transaction || saving) return;
    const result = buildTransactionEditPatch(transaction, {
      amount,
      merchant,
      category,
      note,
      paymentMethod,
      date,
      accountId,
      destinationAccountId,
    }, accounts);
    if (!result.ok) {
      showAlert("Check transaction details", result.message);
      return;
    }

    setSaving(true);
    try {
      await onSave(transaction.id, result.patch);
      Keyboard.dismiss();
    } catch (error) {
      showAlert("Could not update transaction", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const isTransfer = transaction?.type === "transfer";

  return (
    <Modal visible={!!transaction} animationType="slide" transparent statusBarTranslucent onRequestClose={saving ? undefined : onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={saving ? undefined : onClose} accessibilityLabel="Close transaction editor" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title}>Edit transaction</Text>
              {transaction ? <Text style={styles.subtitle}>{transaction.type.replace(/_/g, " ")} · {hideBalances ? "••••" : formatINR(transaction.amount)}</Text> : null}
            </View>
            <Pressable onPress={onClose} disabled={saving} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Close editor">
              <Ionicons name="close" size={21} color={colors.secondary} />
            </Pressable>
          </View>

          {transaction && !isTransactionEditable(transaction) ? (
            <View style={styles.unsupportedBox}>
              <Text style={styles.bodyText}>Edit this linked record in its Investments or Loans section so related balances stay correct.</Text>
            </View>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
              <Text style={styles.label}>Amount (₹)</Text>
              <TextInput style={styles.amountInput} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.muted} maxLength={14} accessibilityLabel="Transaction amount" />

              <Text style={styles.label}>Description</Text>
              <TextInput style={styles.input} value={merchant} onChangeText={setMerchant} placeholder="Merchant or short description" placeholderTextColor={colors.muted} maxLength={120} accessibilityLabel="Merchant or description" />

              <Text style={styles.label}>Category</Text>
              <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="Category" placeholderTextColor={colors.muted} maxLength={60} accessibilityLabel="Transaction category" />

              <Text style={styles.label}>Date</Text>
              <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" maxLength={10} accessibilityLabel="Transaction date in year month day format" />

              {!isTransfer && transaction?.type === "expense" ? (
                <>
                  <Text style={styles.label}>Payment method</Text>
                  <View style={styles.chips}>
                    {paymentMethods.map((method) => {
                      const selected = paymentMethod.toLocaleLowerCase() === method.toLocaleLowerCase();
                      return (
                        <Pressable key={method} onPress={() => setPaymentMethod(method)} style={[styles.chip, selected && styles.chipSelected]} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`Payment method ${method}`}>
                          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{method}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={styles.label}>{isTransfer ? "From account" : "Account"}</Text>
              <View style={styles.chips}>
                {accounts.map((account) => {
                  const selected = account.id === accountId;
                  return (
                    <Pressable key={account.id} onPress={() => setAccountId(account.id)} style={[styles.chip, selected && styles.chipSelected]} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${account.name}, ${account.type}${selected ? ", selected" : ""}`}>
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{account.name}</Text>
                    </Pressable>
                  );
                })}
                {accounts.length === 0 ? <Text style={styles.helpText}>No active accounts are available.</Text> : null}
              </View>

              {isTransfer ? (
                <>
                  <Text style={styles.label}>To account</Text>
                  <View style={styles.chips}>
                    {accounts.filter((account) => account.id !== accountId).map((account) => {
                      const selected = account.id === destinationAccountId;
                      return (
                        <Pressable key={account.id} onPress={() => setDestinationAccountId(account.id)} style={[styles.chip, selected && styles.chipSelected]} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${account.name}, destination account${selected ? ", selected" : ""}`}>
                          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{account.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={styles.label}>Note</Text>
              <TextInput style={[styles.input, styles.noteInput]} value={note} onChangeText={setNote} placeholder="Optional note" placeholderTextColor={colors.muted} maxLength={500} multiline accessibilityLabel="Transaction note" />

              <View style={styles.actions}>
                <Pressable onPress={onClose} disabled={saving} style={styles.cancelButton} accessibilityRole="button"><Text style={styles.cancelText}>Cancel</Text></Pressable>
                <Pressable onPress={() => void submit()} disabled={saving || !transaction} style={[styles.saveButton, (saving || !transaction) && styles.disabled]} accessibilityRole="button" accessibilityState={{ busy: saving, disabled: saving || !transaction }}>
                  <Text style={styles.saveText}>{saving ? "Saving…" : "Save changes"}</Text>
                </Pressable>
              </View>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.65)" },
    sheet: { maxHeight: "92%", backgroundColor: colors.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, borderWidth: 1, borderColor: colors.border },
    handle: { width: 42, height: 4, borderRadius: 99, alignSelf: "center", backgroundColor: colors.border, marginBottom: 14 },
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
    title: { color: colors.text, fontSize: 20, fontWeight: "800" },
    subtitle: { color: colors.secondary, fontSize: 12, marginTop: 3, textTransform: "capitalize" },
    closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
    form: { paddingBottom: 10 },
    label: { color: colors.secondary, fontSize: 12, fontWeight: "700", marginTop: 12, marginBottom: 7 },
    input: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 11, color: colors.text, backgroundColor: colors.surface, fontSize: 14 },
    amountInput: { minHeight: 54, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 14, color: colors.text, backgroundColor: colors.surface, fontSize: 22, fontWeight: "800" },
    noteInput: { minHeight: 72, textAlignVertical: "top" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 9 },
    chipSelected: { borderColor: colors.primary, backgroundColor: colors.lightGold },
    chipText: { color: colors.secondary, fontSize: 12, fontWeight: "600" },
    chipTextSelected: { color: colors.text, fontWeight: "800" },
    helpText: { color: colors.muted, fontSize: 13, paddingVertical: 8 },
    actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 22 },
    cancelButton: { minHeight: 46, justifyContent: "center", paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
    cancelText: { color: colors.secondary, fontWeight: "700" },
    saveButton: { minHeight: 46, justifyContent: "center", alignItems: "center", paddingHorizontal: 20, borderRadius: 14, backgroundColor: colors.primary },
    disabled: { opacity: 0.55 },
    saveText: { color: colors.onPrimary, fontWeight: "800" },
    unsupportedBox: { padding: 16, borderRadius: 16, backgroundColor: colors.surface, marginBottom: 18 },
    bodyText: { color: colors.secondary, fontSize: 14, lineHeight: 21 },
  });
}
