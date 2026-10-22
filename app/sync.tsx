import {useState} from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors} from "@/constants/theme";
import {syncNow} from "@/lib/sync";
import {isSupabaseConfigured} from "@/lib/supabase";

export default function Sync(){
  const insets = useSafeAreaInsets();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(
    "Ready to sync."
  );
  const [result,setResult]=useState<Awaited<
    ReturnType<typeof syncNow>
  >|null>(null);

  const run=async()=>{

    try{

      setBusy(true);

      setMessage(
        "Syncing your finance records…"
      );

      const r=await syncNow();

      setResult(r);
      setMessage(r.message);

    }catch(e:any){

      setMessage(
        e?.message||
        "Cloud sync failed."
      );

    }finally{

      setBusy(false);

    }
  };

  const successful=result?.ok===true;

  return(

    <ScrollView
      style={s.v}
      contentContainerStyle={[
        s.c,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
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
          <Ionicons name="sync-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <View style={s.hero}>

        <Ionicons
          name="sync-outline"
          size={34}
          color="#fff"
        />

        <Text style={s.title}>
          Cloud Sync
        </Text>

        <Text style={s.sub}>
          Keep your private Finance OS records backed up across signed-in sessions.
        </Text>

      </View>

      <View style={s.card}>

        <Text style={s.label}>
          SUPABASE
        </Text>

        <Text style={s.value}>
          {isSupabaseConfigured()
            ?"Configured"
            :"Not configured"}
        </Text>

        <Text style={s.help}>
          Cloud sync requires your Supabase environment variables and an authenticated email account.
        </Text>

      </View>

      <Pressable
        disabled={
          busy||
          !isSupabaseConfigured()
        }
        style={[
          s.btn,
          (busy||
            !isSupabaseConfigured())&&
            s.disabled
        ]}
        onPress={run}
      >

        {busy
          ?(
            <ActivityIndicator
              color="#fff"
            />
          )
          :(
            <View style={s.btnInner}>

              <Ionicons
                name="sync-outline"
                size={18}
                color="#fff"
              />

              <Text style={s.btnText}>
                Sync now
              </Text>

            </View>
          )
        }

      </Pressable>

      <View style={s.status}>

        <Ionicons
          name={
            successful
              ?"checkmark-circle-outline"
              :"information-circle-outline"
          }
          size={20}
          color={
            successful
              ?colors.primary
              :colors.secondary
          }
        />

        <Text style={s.statusText}>
          {message}
        </Text>

      </View>

      {result&&(

        <View style={s.details}>

          <Text style={s.detailsTitle}>
            Sync details
          </Text>

          <View style={s.detailRow}>

            <Text style={s.detailLabel}>
              Queue processed
            </Text>

            <Text style={s.detailValue}>
              {result.processed??0}
            </Text>

          </View>

          <View style={s.detailRow}>

            <Text style={s.detailLabel}>
              Queue failed
            </Text>

            <Text
              style={[
                s.detailValue,
                (result.failed??0)>0&&
                  s.errorValue
              ]}
            >
              {result.failed??0}
            </Text>

          </View>

          <View style={s.detailRow}>

            <Text style={s.detailLabel}>
              Connection
            </Text>

            <Text style={s.detailValue}>
              {result.offline
                ?"Offline"
                :"Online"}
            </Text>

          </View>

        </View>

      )}

      <Text style={s.note}>
        Your local records remain available if cloud synchronization fails. Offline changes can remain in the Sync Queue and retry later.
      </Text>

    </ScrollView>
  );
}

const s=StyleSheet.create({

  v:{
    flex:1,
    backgroundColor:colors.background,
  },

  c:{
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

  hero:{
    backgroundColor:colors.deepBlue,
    borderRadius:24,
    padding:22
  },

  title:{
    fontSize:28,
    fontWeight:"900",
    color:"#fff",
    marginTop:12
  },

  sub:{
    fontSize:12,
    lineHeight:18,
    color:"#DCE9FF",
    marginTop:5
  },

  card:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:17,
    padding:17,
    marginTop:12
  },

  label:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.secondary
  },

  value:{
    fontSize:20,
    fontWeight:"900",
    color:colors.text,
    marginTop:5
  },

  help:{
    fontSize:11,
    lineHeight:16,
    color:colors.secondary,
    marginTop:5
  },

  btn:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:14
  },

  disabled:{
    opacity:.45
  },

  btnInner:{
    flexDirection:"row",
    alignItems:"center",
    gap:8
  },

  btnText:{
    color:"#fff",
    fontWeight:"900"
  },

  status:{
    backgroundColor:colors.lightBlue,
    borderRadius:15,
    padding:14,
    flexDirection:"row",
    gap:9,
    marginTop:12
  },

  statusText:{
    flex:1,
    fontSize:12,
    lineHeight:17,
    color:colors.deepBlue
  },

  details:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:17,
    padding:17,
    marginTop:12
  },

  detailsTitle:{
    fontSize:15,
    fontWeight:"900",
    color:colors.text,
    marginBottom:10
  },

  detailRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    paddingVertical:7,
    borderBottomWidth:1,
    borderBottomColor:colors.border
  },

  detailLabel:{
    fontSize:12,
    color:colors.secondary
  },

  detailValue:{
    fontSize:12,
    fontWeight:"900",
    color:colors.text
  },

  errorValue:{
    color:colors.red
  },

  note:{
    fontSize:11,
    lineHeight:16,
    color:colors.muted,
    marginTop:16
  }

});
