import { View } from "react-native";
import { Redirect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { useTheme } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { LogoReveal } from "@/components/LogoReveal";

export default function Index() {
  const { colors } = useTheme();
  const [ready, setReady] = useState(false);
  const [signed, setSigned] = useState(false);
  const [logoFinished, setLogoFinished] = useState(false);

  const handleLogoFinish = useCallback(() => {
    setLogoFinished(true);
  }, []);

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

      try {
        const { data } = await supabase.auth.getSession();
        if (mounted) {
          setSigned(!!data?.session);
          setReady(true);
        }
      } catch {
        if (mounted) {
          setSigned(false);
          setReady(true);
        }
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
        <LogoReveal onFinish={handleLogoFinish} duration={900} />
      </View>
    );
  }

  // Signed-out Supabase builds enter Auth directly; signed-in or local-only builds enter Home.
  return <Redirect href={supabase && !signed ? "/auth" : "/(tabs)/home"} />;
}
