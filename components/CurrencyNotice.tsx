import React from "react";
import { Text, View } from "react-native";
import { useTheme } from "@/constants/theme";

export function CurrencyNotice() {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="alert" style={{ padding: 12, marginBottom: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
      <Text style={{ color: colors.text, fontWeight: "700", marginBottom: 3 }}>Currency totals need review</Text>
      <Text style={{ color: colors.secondary }}>Some records use a currency other than INR. Totals combine amounts without exchange-rate conversion and may be inaccurate.</Text>
    </View>
  );
}
