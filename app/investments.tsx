import React, { useState } from "react";
import {
  Alert,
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
import { colors, useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { safeGoBack } from "@/lib/navigationBack";
import { marketValue, pnl, pnlPct, portfolioSummary } from "@/lib/investments";
import { useFinanceStore } from "@/lib/store";

export default function Investments() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { holdings, addHolding, deleteHolding } = useFinanceStore();
  const [show, setShow] = useState(false);
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");

  const save = () => {
    const q = Number(qty);
    const c = Number(cost);
    const p = Number(price);
    if (!symbol || !name || !q || !c || !p) {
      Alert.alert("Missing Fields", "Please enter all holding details.");
      return;
    }
    addHolding({
      id: `h_${Date.now()}`,
      symbol: symbol.toUpperCase(),
      name,
      quantity: q,
      averageCost: c,
      currentPrice: p,
      assetClass: "equity",
      currency: "INR",
    });
    setShow(false);
    setSymbol("");
    setName("");
    setQty("");
    setCost("");
    setPrice("");
  };

  const summary = portfolioSummary(holdings);

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 70,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.head}>
          <Pressable
            style={s.backBtn}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            onPress={() => safeGoBack("/finance-more")}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.title}>Investments & Demat</Text>
            <Text style={s.sub}>Holdings, portfolio valuation & P/L</Text>
          </View>

          <Pressable
            style={s.add}
            onPress={() => setShow(true)}
            accessibilityRole="button"
            accessibilityLabel="Add holding"
          >
            <Ionicons name="add" size={24} color={colors.onPrimary} />
          </Pressable>
        </View>

        <View style={s.hero}>
          <Text style={s.label}>PORTFOLIO VALUE · MANUAL / LOCAL TRACKING</Text>
          <Text style={s.value}>{formatINR(summary.market)}</Text>
          <View style={s.heroMetaRow}>
            <Text style={s.heroMeta}>Invested {formatINR(summary.invested)}</Text>
            <Text
              style={[
                s.heroMeta,
                { color: summary.market - summary.invested >= 0 ? colors.green : colors.rose },
              ]}
            >
              P/L {summary.market - summary.invested >= 0 ? "+" : ""}
              {formatINR(summary.market - summary.invested)}
            </Text>
          </View>
          <Text style={[s.meta, { marginTop: 8 }]}>
            Informational only: values reflect entries saved in FinanceOS (no live broker feed or return guarantee).
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [s.ledgerLink, pressed && s.ledgerLinkPressed]}
          onPress={() => router.push("/investment-ledger")}
          accessibilityRole="button"
          accessibilityLabel="Open investment activity ledger"
          accessibilityHint="Record purchases, sales, dividends, and fees for holdings."
        >
          <View style={s.ledgerLinkIcon}>
            <Ionicons name="list-outline" size={17} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.ledgerLinkTitle}>Investment activity</Text>
            <Text style={s.ledgerLinkSub}>Buys, sells, dividends & fees</Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.secondary} />
        </Pressable>

        {holdings.map((h) => {
          const currentPnl = pnl(h);
          const isPos = currentPnl >= 0;
          return (
            <Pressable
              key={h.id}
              style={s.card}
              onLongPress={() =>
                Alert.alert("Delete Holding?", `Remove ${h.name} from your portfolio?`, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => deleteHolding(h.id) },
                ])
              }
            >
              <View style={s.icon}>
                <Ionicons name="trending-up-outline" size={19} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>
                  {h.symbol} · {h.name}
                </Text>
                <Text style={s.meta}>
                  {h.quantity} units · Avg {formatINR(h.averageCost)}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={s.amount}>{formatINR(marketValue(h))}</Text>
                <Text style={[s.meta, { color: isPos ? colors.green : colors.rose }]}>
                  {isPos ? "+" : ""}
                  {formatINR(currentPnl)} ({pnlPct(h).toFixed(1)}%)
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Add Holding Modal */}
      <Modal visible={show} transparent animationType="slide" onRequestClose={() => setShow(false)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>Add Holding</Text>
              <Pressable onPress={() => setShow(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>

            {[
              ["Stock / MF Symbol (e.g. RELIANCE)", symbol, setSymbol],
              ["Holding Name (e.g. Reliance Industries)", name, setName],
              ["Quantity (e.g. 25)", qty, setQty],
              ["Average Purchase Cost ₹", cost, setCost],
              ["Current Market Price ₹", price, setPrice],
            ].map(([ph, v, set]: any) => (
              <TextInput
                key={ph}
                value={v}
                onChangeText={set}
                placeholder={ph}
                placeholderTextColor={colors.muted}
                keyboardType={ph.includes("Symbol") || ph.includes("Name") ? "default" : "decimal-pad"}
                style={s.input}
              />
            ))}

            <Pressable style={s.save} onPress={save}>
              <Text style={s.saveText}>Save Holding to Vault</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  add: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ledgerLink: {
    minHeight: 62,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  ledgerLinkPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  ledgerLinkIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(56, 189, 248, 0.12)",
  },
  ledgerLinkTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  ledgerLinkSub: {
    marginTop: 2,
    color: colors.secondary,
    fontSize: 11,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.secondary,
  },
  value: {
    fontSize: 30,
    fontWeight: "900",
    color: colors.text,
    marginTop: 6,
  },
  heroMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  heroMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  name: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.cardElevated,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    paddingBottom: Platform.OS === "ios" ? 40 : 25,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sheetHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 13,
    color: colors.text,
    backgroundColor: colors.background,
    marginBottom: 10,
  },
  save: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  saveText: {
    color: colors.onPrimary,
    fontWeight: "900",
    fontSize: 14,
  },
});
