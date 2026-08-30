import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { colors, radius } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [loading,setLoading]=useState(false);
  const submit=async()=>{
    if(!email || !password) return Alert.alert("Missing details","Enter your email and password.");
    if(!supabase) return router.replace("/(tabs)/home");
    setLoading(true);
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    setLoading(false);
    if(error) return Alert.alert("Login failed",error.message);
    router.replace("/(tabs)/home");
  };
  return <View style={s.screen}>
    <View style={s.logo}><Text style={s.logoText}>F</Text></View>
    <Text style={s.brand}>Finance OS</Text><Text style={s.title}>Your money. One place.</Text>
    <Text style={s.subtitle}>Private financial command center.</Text>
    <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={s.input}/>
    <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry style={s.input}/>
    <Pressable onPress={submit} style={s.button}><Text style={s.buttonText}>{loading?"Signing in…":"Sign in"}</Text></Pressable>
    <Pressable onPress={()=>router.push("/auth/forgot-password")}><Text style={s.forgot}>Forgot password?</Text></Pressable>
    {!supabase && <Text style={s.demo}>Development mode: Supabase credentials are not configured.</Text>}
  </View>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background,padding:24,justifyContent:"center"},logo:{width:64,height:64,borderRadius:20,backgroundColor:colors.deepBlue,alignItems:"center",justifyContent:"center",alignSelf:"center",marginBottom:14},logoText:{fontSize:30,fontWeight:"900",color:"#fff"},brand:{fontSize:13,fontWeight:"900",letterSpacing:1.5,textAlign:"center",color:colors.primary},title:{fontSize:30,fontWeight:"900",color:colors.text,textAlign:"center",marginTop:7},subtitle:{fontSize:14,color:colors.secondary,textAlign:"center",marginBottom:28},input:{height:54,backgroundColor:"#fff",borderRadius:15,paddingHorizontal:16,fontSize:15,color:colors.text,marginBottom:12,borderWidth:1,borderColor:colors.border},button:{height:54,borderRadius:15,backgroundColor:colors.primary,alignItems:"center",justifyContent:"center",marginTop:4},buttonText:{color:"#fff",fontWeight:"900",fontSize:15},forgot:{textAlign:"center",color:colors.primary,fontWeight:"800",marginTop:18},demo:{textAlign:"center",fontSize:11,color:colors.secondary,marginTop:20}});
