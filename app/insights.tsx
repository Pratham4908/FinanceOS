import { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ThemeColors, useTheme} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {generateInsights} from "@/lib/insights";
import {useFinanceStore} from "@/lib/store";

export default function Insights(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const transactions=useFinanceStore(s=>s.transactions);
  const items=generateInsights(transactions);

  const appearance=(severity:"critical"|"warning"|"info")=>{
    if(severity==="critical"){
      return{
        backgroundColor:colors.lightRed,
        icon:"alert-circle-outline" as const,
        iconColor:colors.red
      };
    }

    if(severity==="warning"){
      return{
        backgroundColor:colors.lightRed,
        icon:"warning-outline" as const,
        iconColor:colors.red
      };
    }

    return{
      backgroundColor:colors.lightBlue,
      icon:"sparkles-outline" as const,
      iconColor:colors.primary
    };
  };

  return(
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 70,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >

      <View style={s.topNav}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerIconSmall}>
          <Ionicons name="bulb-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.title}>Insights</Text>

      <Text style={s.sub}>
        Useful signals from your own financial records.
      </Text>

      {items.map(x=>{
        const a=appearance(x.severity);

        return(
          <View style={s.card} key={x.id}>

            <View
              style={[
                s.icon,
                {backgroundColor:a.backgroundColor}
              ]}
            >
              <Ionicons
                name={a.icon}
                size={21}
                color={a.iconColor}
              />
            </View>

            <View style={{flex:1}}>

              <View style={s.titleRow}>

                <Text style={s.name}>
                  {x.title}
                </Text>

                <View
                  style={[
                    s.badge,
                    {
                      backgroundColor:
                        a.backgroundColor
                    }
                  ]}
                >
                  <Text
                    style={[
                      s.badgeText,
                      {color:a.iconColor}
                    ]}
                  >
                    {x.severity.toUpperCase()}
                  </Text>
                </View>

              </View>

              <Text style={s.msg}>
                {x.message}
              </Text>

              {x.amount!==undefined&&(
                <Text
                  style={[
                    s.amount,
                    {color:a.iconColor}
                  ]}
                >
                  {formatINR(x.amount)}
                </Text>
              )}

            </View>

          </View>
        );
      })}

      {!items.length&&(
        <View style={s.empty}>

          <View style={s.emptyIcon}>
            <Ionicons
              name="sparkles-outline"
              size={28}
              color={colors.primary}
            />
          </View>

          <Text style={s.emptyTitle}>
            No notable signals yet
          </Text>

          <Text style={s.emptyText}>
            Keep recording transactions and FinanceOS
            will surface useful patterns automatically.
          </Text>

        </View>
      )}

      <View style={s.note}>

        <Ionicons
          name="shield-checkmark-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.noteText}>
          Insights are calculated locally from your
          FinanceOS records. They are informational and
          are not financial advice.
        </Text>

      </View>

    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({

  screen:{
    flex:1,
    backgroundColor:colors.background
  },

  content:{
    padding:20,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  topNav:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:16,
  },

  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
  },

  headerIconSmall:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
  },

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  sub:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4,
    marginBottom:18
  },

  card:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:17,
    padding:15,
    flexDirection:"row",
    marginBottom:8
  },

  icon:{
    width:44,
    height:44,
    borderRadius:13,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  titleRow:{
    flexDirection:"row",
    alignItems:"center",
    gap:7
  },

  name:{
    flex:1,
    fontWeight:"900",
    color:colors.text
  },

  badge:{
    borderRadius:8,
    paddingHorizontal:7,
    paddingVertical:4
  },

  badgeText:{
    fontSize:8,
    fontWeight:"900",
    letterSpacing:.5
  },

  msg:{
    fontSize:12,
    color:colors.secondary,
    lineHeight:17,
    marginTop:5
  },

  amount:{
    fontWeight:"900",
    marginTop:7
  },

  empty:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:24,
    alignItems:"center"
  },

  emptyIcon:{
    width:54,
    height:54,
    borderRadius:17,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  emptyTitle:{
    fontSize:16,
    fontWeight:"900",
    color:colors.text,
    marginTop:10
  },

  emptyText:{
    fontSize:11,
    color:colors.secondary,
    lineHeight:17,
    textAlign:"center",
    marginTop:5
  },

  note:{
    marginTop:16,
    backgroundColor:colors.lightBlue,
    borderRadius:15,
    padding:14,
    flexDirection:"row",
    gap:10
  },

  noteText:{
    flex:1,
    fontSize:11,
    color:colors.onLightBlue,
    lineHeight:16
  }

});
