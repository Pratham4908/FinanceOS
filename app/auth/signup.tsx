import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { colors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

export default function Signup(){
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState(""); const [loading,setLoading]=useState(false);
 const submit=async()=>{
  if(!email||!password) return Alert.alert("Missing details","Enter your email and password.");
  if(password!==confirm) return Alert.alert("Passwords don't match","Enter the same password twice.");
  if(password.length<8) return Alert.alert("Password too short","Use at least 8 characters.");
  if(!supabase) return Alert.alert("Development mode","Connect Supabase to create a real account.");
  setLoading(true); const {error}=await supabase.auth.signUp({email:email.trim(),password});
  setLoading(false); if(error) return Alert.alert("Sign up failed",error.message);
  Alert.alert("Check your email","Verify your email, then sign in.",[{text:"OK",onPress:()=>router.replace("/auth/login")}]);
 };
 return <View style={s.screen}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.title}>Create your private account</Text><Text style={s.subtitle}>Your financial data belongs to you.</Text>
 <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={s.input}/>
 <TextInput value={password} onChangeText={setPassword} placeholder="Password (8+ characters)" placeholderTextColor={colors.muted} secureTextEntry style={s.input}/>
 <TextInput value={confirm} onChangeText={setConfirm} placeholder="Confirm password" placeholderTextColor={colors.muted} secureTextEntry style={s.input}/>
 <Pressable onPress={submit} style={s.button}><Text style={s.buttonText}>{loading?"Creating…":"Create account"}</Text></Pressable>
 </View>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background,padding:24,paddingTop:65},back:{fontSize:16,fontWeight:"800",color:colors.primary,marginBottom:35},title:{fontSize:30,fontWeight:"900",color:colors.text},subtitle:{fontSize:14,color:colors.secondary,marginTop:7,marginBottom:28},input:{height:54,backgroundColor:"#fff",borderRadius:15,paddingHorizontal:16,fontSize:15,color:colors.text,marginBottom:12,borderWidth:1,borderColor:colors.border},button:{height:54,borderRadius:15,backgroundColor:colors.primary,alignItems:"center",justifyContent:"center",marginTop:4},buttonText:{color:"#fff",fontWeight:"900",fontSize:15}});
