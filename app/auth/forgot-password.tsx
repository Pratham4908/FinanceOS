import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { colors } from "@/constants/theme";
import { sendPasswordReset } from "@/lib/auth";

export default function ForgotPassword(){
 const [email,setEmail]=useState(""); const [loading,setLoading]=useState(false);
 const submit=async()=>{
  if(!email.trim()){
    return Alert.alert("Enter your email");
  }

  setLoading(true);

  try{
    await sendPasswordReset(email);
    Alert.alert(
      "Email sent",
      "Check your inbox for the password recovery link."
    );
  }catch(error:any){
    Alert.alert(
      "Unable to send",
      error?.message || "Please try again."
    );
  }finally{
    setLoading(false);
  }
};
 return <View style={s.screen}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.title}>Reset password</Text><Text style={s.subtitle}>We'll send a secure recovery link to your email.</Text><TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={s.input}/><Pressable onPress={submit} style={s.button}><Text style={s.buttonText}>{loading?"Sending…":"Send recovery link"}</Text></Pressable></View>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background,padding:24,paddingTop:65},back:{fontSize:16,fontWeight:"800",color:colors.primary,marginBottom:35},title:{fontSize:30,fontWeight:"900",color:colors.text},subtitle:{fontSize:14,color:colors.secondary,marginTop:7,marginBottom:28},input:{height:54,backgroundColor:"#fff",borderRadius:15,paddingHorizontal:16,fontSize:15,color:colors.text,marginBottom:12,borderWidth:1,borderColor:colors.border},button:{height:54,borderRadius:15,backgroundColor:colors.primary,alignItems:"center",justifyContent:"center"},buttonText:{color:"#fff",fontWeight:"900",fontSize:15}});
