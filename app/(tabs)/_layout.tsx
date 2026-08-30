import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/constants/theme";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { height: 74, paddingTop: 8, paddingBottom: 10, backgroundColor: "#fff", borderTopColor: colors.border },
      tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
    }}>
      <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: ({color,size}) => <Ionicons name="grid-outline" size={size} color={color}/> }} />
      <Tabs.Screen name="transactions" options={{ title: "Activity", tabBarIcon: ({color,size}) => <Ionicons name="swap-horizontal-outline" size={size} color={color}/> }} />
      <Tabs.Screen name="assets" options={{ title: "Assets", tabBarIcon: ({color,size}) => <Ionicons name="layers-outline" size={size} color={color}/> }} />
      <Tabs.Screen name="analytics" options={{ title: "Analytics", tabBarIcon: ({color,size}) => <Ionicons name="bar-chart-outline" size={size} color={color}/> }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: ({color,size}) => <Ionicons name="menu-outline" size={size} color={color}/> }} />
    </Tabs>
  );
}
