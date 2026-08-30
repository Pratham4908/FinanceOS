import {useState} from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {colors} from "@/constants/theme";
import {
  pullAll,
  replaceCloudSnapshot
} from "@/lib/cloud";
import {useFinanceStore} from "@/lib/store";

export default function Backup(){

  const {
    accounts,
    transactions,
    assets,
    liabilities,
    goals,
    syncFromCloud
  }=useFinanceStore();

  const [busy,setBusy]=useState(false);

  const backup=async()=>{

    try{

      setBusy(true);

      await replaceCloudSnapshot({
        accounts,
        transactions,
        assets,
        liabilities,
        goals
      });

      Alert.alert(
        "Backup complete",
        "Your authenticated cloud copy has been updated."
      );

    }catch(e:any){

      Alert.alert(
        "Backup unavailable",
        e?.message||
        "Configure Supabase first."
      );

    }finally{

      setBusy(false);

    }
  };

  const check=async()=>{

    try{

      setBusy(true);

      const data=await pullAll();

      Alert.alert(
        data
          ?"Cloud backup found"
          :"No cloud backup",
        data
          ?"Your authenticated cloud backup is available."
          :"No cloud backup was found."
      );

    }catch(e:any){

      Alert.alert(
        "Unavailable",
        e?.message||
        "Unable to check cloud."
      );

    }finally{

      setBusy(false);

    }
  };

  const restore=async()=>{

    try{

      setBusy(true);

      const data=await pullAll();

      if(!data){

        Alert.alert(
          "Restore unavailable",
          "No authenticated cloud backup was found."
        );

        return;
      }

      Alert.alert(
        "Restore cloud backup?",
        "This will replace your current local financial records with the authenticated cloud copy.",
        [
          {
            text:"Cancel",
            style:"cancel"
          },
          {
            text:"Restore",
            style:"destructive",
            onPress:()=>{

              try{

                syncFromCloud(data);

                Alert.alert(
                  "Restore complete",
                  "Your local Finance OS records were restored from the cloud backup."
                );

              }catch(e:any){

                Alert.alert(
                  "Restore failed",
                  e?.message||
                  "Unable to restore the cloud backup."
                );

              }

            }
          }
        ]
      );

    }catch(e:any){

      Alert.alert(
        "Restore unavailable",
        e?.message||
        "Unable to access the cloud backup."
      );

    }finally{

      setBusy(false);

    }
  };

  return(

    <View style={s.v}>

      <View style={s.icon}>

        <Ionicons
          name="cloud-done-outline"
          size={30}
          color={colors.primary}
        />

      </View>

      <Text style={s.t}>
        Backup & Restore
      </Text>

      <Text style={s.p}>
        Securely keep a cloud copy of your financial records under your authenticated account.
      </Text>

      <Pressable
        style={s.primary}
        onPress={backup}
        disabled={busy}
      >

        <Ionicons
          name="cloud-upload-outline"
          size={18}
          color="#fff"
        />

        <Text style={s.pt}>
          {busy
            ?"Working…"
            :"Back up now"}
        </Text>

      </Pressable>

      <Pressable
        style={s.secondary}
        onPress={check}
        disabled={busy}
      >

        <Ionicons
          name="cloud-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.st}>
          Check cloud backup
        </Text>

      </Pressable>

      <Pressable
        style={s.restore}
        onPress={restore}
        disabled={busy}
      >

        <Ionicons
          name="cloud-download-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.restoreText}>
          Restore from cloud
        </Text>

      </Pressable>

      <View style={s.warning}>

        <Ionicons
          name="warning-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.warningText}>
          Restoring replaces your current local records. Review the confirmation before proceeding.
        </Text>

      </View>

      <Text style={s.note}>
        Never store banking passwords, UPI PINs, CVVs or OTPs in Finance OS.
      </Text>

    </View>
  );
}

const s=StyleSheet.create({

  v:{
    flex:1,
    backgroundColor:colors.background,
    padding:24,
    paddingTop:75
  },

  icon:{
    width:62,
    height:62,
    borderRadius:20,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  t:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text,
    marginTop:16
  },

  p:{
    fontSize:14,
    color:colors.secondary,
    lineHeight:21,
    marginTop:8
  },

  primary:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:8,
    marginTop:25
  },

  pt:{
    color:"#fff",
    fontWeight:"900"
  },

  secondary:{
    height:52,
    borderRadius:15,
    backgroundColor:"#fff",
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:8,
    marginTop:10
  },

  st:{
    color:colors.primary,
    fontWeight:"900"
  },

  restore:{
    height:52,
    borderRadius:15,
    backgroundColor:"#fff",
    borderWidth:1,
    borderColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:8,
    marginTop:10
  },

  restoreText:{
    color:colors.primary,
    fontWeight:"900"
  },

  warning:{
    marginTop:14,
    padding:14,
    borderRadius:15,
    backgroundColor:colors.lightBlue,
    flexDirection:"row",
    gap:9,
    alignItems:"center"
  },

  warningText:{
    flex:1,
    fontSize:11,
    lineHeight:16,
    color:colors.deepBlue
  },

  note:{
    fontSize:11,
    color:colors.muted,
    lineHeight:16,
    marginTop:18
  }

});
