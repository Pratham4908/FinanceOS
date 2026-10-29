import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";

import { colors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/components/BrandLogo";

export default function Index() {
  const [ready, setReady] = useState(false);
  const [signed, setSigned] = useState(false);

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
        setSigned(!!data.session);
        setReady(true);
      }
    };

    void checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
        }}
      >
        <BrandLogo size="lg" showText={true} />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return <Redirect href={signed ? "/(tabs)/home" : "/auth"} />;
}
