import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatCurrency, formatINR } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import {
  parseFinancialSMS,
  parseMultipleSMS,
  checkClipboardForFinancialSMS,
  importBatchSMSAlerts,
  importParsedSMSAlert,
  ParsedSMSAlert,
} from "@/lib/smsTracker";

export default function SMSTrackerScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { accounts, hideBalances } = useFinanceStore();

  const [inputText, setInputText] = useState("");
  const [parsedList, setParsedList] = useState<ParsedSMSAlert[]>([]);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [clipboardAlert, setClipboardAlert] = useState<ParsedSMSAlert | null>(null);
  const [importing, setImporting] = useState(false);
  const [targetAccountId, setTargetAccountId] = useState<string | undefined>();

  useEffect(() => {
    if (!targetAccountId && accounts.length === 1) {
      setTargetAccountId(accounts[0].id);
    }
  }, [accounts, targetAccountId]);

  const handleCheckClipboard = async () => {
    const alert = await checkClipboardForFinancialSMS();
    if (alert) {
      setClipboardAlert(alert);
    }
  };

  const handleParseInput = () => {
    if (!inputText.trim()) {
      Alert.alert("Empty Text", "Please paste one or more transactional SMS messages.");
      return;
    }
    const results = parseMultipleSMS(inputText);
    if (results.length === 0) {
      // Try single parse
      const single = parseFinancialSMS(inputText);
      if (single) {
        setParsedList([single]);
      } else {
        Alert.alert(
          "No Financial SMS Detected",
          "Could not detect amount or bank details. Ensure the text contains Rs./INR and debit/credit keywords."
        );
      }
    } else {
      setParsedList(results);
    }
  };

  const handleImportItem = async (alert: ParsedSMSAlert) => {
    try {
      const res = await importParsedSMSAlert(
        alert,
        targetAccountId || (accounts.length === 1 ? accounts[0].id : undefined)
      );
      if (res.isDuplicate) {
        Alert.alert("Already Recorded", `This transaction (${alert.referenceNo}) is already saved in your ledger.`);
      } else {
        setImportedIds((prev) => new Set(prev).add(alert.id));
        Alert.alert("Added to Ledger", `Saved ${alert.merchant} for ${formatINR(alert.amount)} in this app.`);
      }
    } catch (e: any) {
      Alert.alert("Import Error", e?.message || "Could not save transaction");
    }
  };

  const handleImportAll = async () => {
    if (importing) return;
    const pending = parsedList.filter((item) => !importedIds.has(item.id));
    if (!pending.length) return;

    setImporting(true);
    try {
      const result = await importBatchSMSAlerts(
        pending,
        targetAccountId || (accounts.length === 1 ? accounts[0].id : undefined)
      );
      Alert.alert(
        "Batch Complete",
        `Imported ${result.importedCount} new transaction(s); skipped ${result.duplicateCount} duplicate(s).`
      );
      setParsedList([]);
      setInputText("");
    } catch {
      Alert.alert("Import Failed", "Some messages could not be saved. Check that you have an account in Finance OS and try again.");
    } finally {
      setImporting(false);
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
        {/* Header */}
        <View style={s.header}>
          <Pressable
            style={s.backBtn}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>

          <Text style={s.headerTitle}>SMS Transaction Parser</Text>

          <Pressable
            style={s.refreshBtn}
            onPress={handleCheckClipboard}
            accessibilityRole="button"
            accessibilityLabel="Check clipboard"
          >
            <Ionicons name="clipboard-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {/* Manual clipboard and paste workflow */}
        <View style={s.liveStatusBanner}>
          <View style={s.liveStatusTop}>
            <View style={s.livePulseDot} />
            <Text style={s.liveStatusTitle}>MANUAL IMPORT</Text>
          </View>
          <Text style={s.liveStatusSub}>
            Paste a bank message or choose Check Clipboard. Finance OS does not read SMS messages automatically.
          </Text>
        </View>

        {/* Clipboard Detected Floating Banner */}
        {clipboardAlert && (
          <View style={s.clipboardCard}>
            <View style={s.clipboardHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="flash" size={16} color={colors.primary} />
                <Text style={s.clipboardHeading}>Clipboard Message Found</Text>
              </View>
              <Pressable onPress={() => setClipboardAlert(null)}>
                <Ionicons name="close" size={18} color={colors.secondary} />
              </Pressable>
            </View>

            <View style={s.clipboardBody}>
              <View style={{ flex: 1 }}>
                <Text style={s.clipboardMerchant}>{clipboardAlert.merchant}</Text>
                <Text style={s.clipboardMeta}>
                  {clipboardAlert.bankName} · {clipboardAlert.paymentMethod}
                  {clipboardAlert.accountTail ? ` · A/c **${clipboardAlert.accountTail}` : ""}
                </Text>
              </View>
              <Text
                style={[
                  s.clipboardAmount,
                  { color: clipboardAlert.type === "income" ? colors.green : colors.rose },
                ]}
              >
                {clipboardAlert.type === "income" ? "+" : "-"}
                {formatCurrency(clipboardAlert.amount, hideBalances)}
              </Text>
            </View>

            <Pressable
              style={s.clipboardAddBtn}
              onPress={() => {
                void handleImportItem(clipboardAlert);
                setClipboardAlert(null);
              }}
            >
              <Text style={s.clipboardAddBtnText}>1-Tap Add to Ledger</Text>
            </Pressable>
          </View>
        )}

        <>
            {/* Input Box */}
            <Text style={s.inputLabel}>PASTE BANK TRANSACTION SMS</Text>
            <TextInput
              style={s.textArea}
              multiline
              value={inputText}
              onChangeText={setInputText}
              placeholder="Paste SMS here e.g.&#10;Rs. 450.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912."
              placeholderTextColor={colors.muted}
            />

            <View style={s.actionRow}>
              <Pressable style={s.parseBtn} onPress={handleParseInput}>
                <Ionicons name="sparkles" size={16} color="#000" />
                <Text style={s.parseBtnText}>Parse & Categorize SMS</Text>
              </Pressable>

              <Pressable
                style={s.clipboardPasteBtn}
                onPress={async () => {
                  const txt = await Clipboard.getStringAsync();
                  if (txt) {
                    setInputText(txt);
                    const multiple = parseMultipleSMS(txt);
                    if (multiple.length) {
                      setParsedList(multiple);
                    } else {
                      const single = parseFinancialSMS(txt);
                      if (single) setParsedList([single]);
                    }
                  }
                }}
              >
                <Ionicons name="clipboard" size={16} color={colors.primary} />
                <Text style={s.clipboardPasteBtnText}>Paste</Text>
              </Pressable>
            </View>

            {accounts.length === 0 ? (
              <Text style={{ color: colors.secondary, fontSize: 12, marginTop: 10 }}>
                Add an account before importing parsed transactions.
              </Text>
            ) : accounts.length > 1 ? (
              <View style={{ marginTop: 14 }}>
                <Text style={s.inputLabel}>DEFAULT IMPORT ACCOUNT</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {accounts.map((account) => {
                    const selected = targetAccountId === account.id;
                    return (
                      <Pressable
                        key={account.id}
                        onPress={() => setTargetAccountId(account.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Import unmatched messages to ${account.name}`}
                        accessibilityState={{ selected }}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: selected ? colors.primary : colors.border,
                          backgroundColor: selected ? colors.lightBlue : colors.card,
                        }}
                      >
                        <Text style={{ color: selected ? colors.primary : colors.text, fontSize: 12, fontWeight: "700" }}>
                          {account.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Parsed Results Stack */}
            {parsedList.length > 0 && (
              <View style={s.resultsContainer}>
                <View style={s.resultsHeader}>
                  <Text style={s.resultsTitle}>
                    Extracted Transactions ({parsedList.length})
                  </Text>
                  {parsedList.length > 1 && (
                    <Pressable onPress={() => void handleImportAll()} disabled={importing}>
                      <Text style={s.importAllLink}>{importing ? "Importing…" : "Import All to Ledger"}</Text>
                    </Pressable>
                  )}
                </View>

                {parsedList.map((item) => {
                  const isImported = importedIds.has(item.id);
                  const isIncome = item.type === "income";

                  return (
                    <View key={item.id} style={s.parsedCard}>
                      <View style={s.cardTopRow}>
                        <View
                          style={[
                            s.typeBadge,
                            {
                              backgroundColor: isIncome
                                ? "rgba(16, 185, 129, 0.15)"
                                : "rgba(244, 63, 94, 0.15)",
                            },
                          ]}
                        >
                          <Ionicons
                            name={isIncome ? "arrow-down-circle" : "arrow-up-circle"}
                            size={12}
                            color={isIncome ? colors.green : colors.rose}
                          />
                          <Text
                            style={[
                              s.typeBadgeText,
                              { color: isIncome ? colors.green : colors.rose },
                            ]}
                          >
                            {isIncome ? "Inflow (Credit)" : "Outflow (Debit)"}
                          </Text>
                        </View>

                        <Text style={s.bankTagText}>{item.bankName}</Text>
                      </View>

                      <View style={s.cardBodyRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                          <Text style={s.cardMerchant}>{item.merchant}</Text>
                          <View style={s.cardTagsRow}>
                            <View style={s.tagPill}>
                              <Text style={s.tagPillText}>{item.category}</Text>
                            </View>
                            <View style={s.tagPill}>
                              <Text style={s.tagPillText}>{item.paymentMethod}</Text>
                            </View>
                            {item.accountTail && (
                              <View style={s.tagPill}>
                                <Text style={s.tagPillText}>A/c **{item.accountTail}</Text>
                              </View>
                            )}
                          </View>
                        </View>

                        <Text
                          style={[
                            s.cardAmount,
                            { color: isIncome ? colors.green : colors.rose },
                          ]}
                        >
                          {isIncome ? "+" : "-"}
                          {formatCurrency(item.amount, hideBalances)}
                        </Text>
                      </View>

                      <View style={s.cardFooterRow}>
                        <Text style={s.refText}>Ref: {item.referenceNo}</Text>

                        <Pressable
                          style={[s.itemSyncBtn, isImported && s.itemSyncBtnDone]}
                          disabled={isImported}
                          onPress={() => void handleImportItem(item)}
                        >
                          <Ionicons
                            name={isImported ? "checkmark-circle" : "arrow-forward"}
                            size={14}
                            color={isImported ? colors.green : "#000"}
                          />
                          <Text
                            style={[
                              s.itemSyncBtnText,
                              isImported && { color: colors.green },
                            ]}
                          >
                            {isImported ? "Recorded" : "Save to Ledger"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
      </ScrollView>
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
    refreshBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    liveStatusBanner: {
      backgroundColor: "rgba(16, 185, 129, 0.08)",
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
      marginBottom: 14,
    },
    liveStatusTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 4,
    },
    livePulseDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
    liveStatusTitle: {
      fontSize: 11,
      fontWeight: "900",
      color: colors.green,
      letterSpacing: 0.8,
    },
    liveStatusSub: {
      fontSize: 11.5,
      color: colors.secondary,
      lineHeight: 16,
    },
    clipboardCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.35)",
      marginBottom: 14,
    },
    clipboardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    clipboardHeading: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    clipboardBody: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    clipboardMerchant: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
    },
    clipboardMeta: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    clipboardAmount: {
      fontSize: 18,
      fontWeight: "900",
    },
    clipboardAddBtn: {
      backgroundColor: colors.primary,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
    },
    clipboardAddBtnText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: "#000",
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    textArea: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      color: colors.text,
      fontSize: 13,
      minHeight: 110,
      textAlignVertical: "top",
      marginBottom: 10,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 18,
    },
    parseBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 12,
      borderRadius: 12,
    },
    parseBtnText: {
      fontSize: 13,
      fontWeight: "900",
      color: "#000",
    },
    clipboardPasteBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.card,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    clipboardPasteBtnText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    resultsContainer: {
      gap: 10,
    },
    resultsHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    resultsTitle: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },
    importAllLink: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    parsedCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    typeBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    typeBadgeText: {
      fontSize: 10,
      fontWeight: "800",
    },
    bankTagText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    cardBodyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    cardMerchant: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 4,
    },
    cardTagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    tagPill: {
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 5,
    },
    tagPillText: {
      fontSize: 10,
      color: colors.secondary,
      fontWeight: "600",
    },
    cardAmount: {
      fontSize: 20,
      fontWeight: "900",
    },
    cardFooterRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.06)",
    },
    refText: {
      fontSize: 10.5,
      color: colors.muted,
      fontWeight: "600",
    },
    itemSyncBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    itemSyncBtnDone: {
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
    },
    itemSyncBtnText: {
      fontSize: 11,
      fontWeight: "900",
      color: "#000",
    },
  });
}
