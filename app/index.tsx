import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";

import { colors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { LogoReveal } from "@/components/LogoReveal";

export default function Index() {
  const [ready, setReady] = useState(false);
  const [signed, setSigned] = useState(false);
  const [logoFinished, setLogoFinished] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      if (!supabase) {
        if (mounted) {
          setSigned(false);
          setReady(true);
        }
        return;
      }

      const { data } = await supabase.auth.getSession();

      if (mounted) {
        setSigned(!!data?.session);
        setReady(true);
      }
    };

    void checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  if (!ready || !logoFinished) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LogoReveal onFinish={() => setLogoFinished(true)} duration={900} />
      </View>
    );
  }

  // Bypass auth login wall: jump directly into the full FinancesOS dashboard
  return <Redirect href="/(tabs)/home" />;
}
