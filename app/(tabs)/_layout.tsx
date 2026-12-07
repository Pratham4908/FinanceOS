import { Tabs, router } from "expo-router";
import { useState } from "react";
import { RadialSpeedDial } from "@/components/RadialSpeedDial";
import { Ionicons } from "@expo/vector-icons";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/constants/theme";
import { getQuickActionRoute } from "@/lib/quickActions";
import * as Haptics from "expo-haptics";

export default function TabsLayout() {
  const { colors, themeMode } = useTheme();
  const insets = useSafeAreaInsets();
  const [showSpeedDial, setShowSpeedDial] = useState(false);

  return (
    <>
    <Tabs
      key={themeMode}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 60 + Math.max(insets.bottom, Platform.OS === "android" ? 6 : 10),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: colors.backgroundElevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 8,
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
        },
        tabBarItemStyle: {
          justifyContent: "center",
          alignItems: "center",
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={21}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "receipt" : "receipt-outline"}
              size={21}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: "Money Coach",
          tabBarButton: () => (
            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                setShowSpeedDial(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Open quick actions"
              accessibilityHint="Choose a transaction, transfer, SMS import, or Money Coach."
              style={({ pressed }) => ({
                top: -16,
                justifyContent: "center",
                alignItems: "center",
                opacity: pressed ? 0.88 : 1,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              <View
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: colors.primary,
                  justifyContent: "center",
                  alignItems: "center",
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.6,
                  shadowRadius: 10,
                  elevation: 9,
                  borderWidth: 3,
                  borderColor: colors.backgroundElevated,
                }}
              >
                <Ionicons name="add" size={30} color={colors.onPrimary} />
              </View>
              <Text style={{ fontSize: 9.5, fontWeight: "900", color: colors.primary, marginTop: 2 }}>
                Quick Action
              </Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="budgets"
        options={{
          title: "Budgets",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "pie-chart" : "pie-chart-outline"}
              size={21}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: "Goals",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "flag" : "flag-outline"}
              size={21}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen name="assets" options={{ href: null }} />
      <Tabs.Screen name="analytics" options={{ href: null }} />
      <Tabs.Screen name="accounts" options={{ href: null }} />
      <Tabs.Screen name="more" options={{ href: null }} />
    </Tabs>
      <RadialSpeedDial
        visible={showSpeedDial}
        onClose={() => setShowSpeedDial(false)}
        onSelectAction={(action) => {
          setShowSpeedDial(false);
          router.push(getQuickActionRoute(action) as any);
        }}
      />
    </>
  );
}
