import{useEffect, useMemo}from"react";
import{Pressable,StyleSheet,Text,View}from"react-native";
import{router}from"expo-router";
import{ThemeColors, useTheme}from"@/constants/theme";
export default function ErrorScreen({error,retry}:{error:Error;retry:()=>void}){
 const { colors, isLight } = useTheme();
 const s = useMemo(() => createStyles(colors), [colors, isLight]);
 useEffect(()=>{void error},[error]);
 return <View style={s.v}><Text style={s.t}>Something went wrong</Text><Text style={s.sub}>Finance OS kept this screen isolated. Your local financial records are not intentionally cleared by an app error.</Text><Pressable style={s.btn} onPress={retry}><Text style={s.btnT}>Try again</Text></Pressable><Pressable onPress={()=>router.replace("/(tabs)/home")}><Text style={s.link}>Return to home</Text></Pressable></View>
}
const createStyles = (colors: ThemeColors) => StyleSheet.create({v:{flex:1,backgroundColor:colors.background,alignItems:"center",justifyContent:"center",padding:24},t:{fontSize:26,fontWeight:"900",color:colors.text,textAlign:"center"},sub:{fontSize:13,lineHeight:19,color:colors.secondary,textAlign:"center",marginTop:8,marginBottom:18},btn:{height:50,minWidth:150,borderRadius:15,backgroundColor:colors.primary,alignItems:"center",justifyContent:"center"},btnT:{color:colors.onPrimary,fontWeight:"900"},link:{color:colors.primary,fontWeight:"800",marginTop:16}});
