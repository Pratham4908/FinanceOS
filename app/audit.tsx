import{useMemo}from"react";import{ScrollView,StyleSheet,Text,View}from"react-native";import{Ionicons}from"@expo/vector-icons";import{colors}from"@/constants/theme";
const checks=[
["Sensitive client credentials","Provider secrets are isolated from client sync"],
["RLS","Every user-owned table must use auth.uid() policies"],
["Realtime","Only approved user-owned tables are exposed"],
["Offline queue","Queue is persistent and retryable"],
["Conflict handling","Version/timestamp resolution is defined"],
["Authentication","Email sign-in, signup and reset exist"],
["Build config","Expo + EAS production profiles exist"],
["Provider consent","Connection lifecycle supports revoke"]
];
export default function Audit(){const rows=useMemo(()=>checks.map(([name,desc])=>({name,desc})),[]);return <ScrollView style={s.v} contentContainerStyle={s.c}><Text style={s.t}>Security Audit</Text><Text style={s.sub}>Architecture checklist. Each item still requires environment-specific verification.</Text>{rows.map(x=><View style={s.row} key={x.name}><View style={s.icon}><Ionicons name="shield-checkmark-outline" size={18} color={colors.primary}/></View><View style={{flex:1}}><Text style={s.name}>{x.name}</Text><Text style={s.desc}>{x.desc}</Text></View></View>)}<View style={s.note}><Text style={s.noteT}>Static architecture is not proof of production security. Run the database and device tests before release.</Text></View></ScrollView>}
const s=StyleSheet.create({v:{flex:1,backgroundColor:colors.background},c:{padding:20,paddingTop:58,paddingBottom:50},t:{fontSize:30,fontWeight:"900",color:colors.text},sub:{fontSize:13,lineHeight:18,color:colors.secondary,marginTop:4,marginBottom:18},row:{backgroundColor:"#fff",borderRadius:15,padding:14,flexDirection:"row",marginBottom:7},icon:{width:39,height:39,borderRadius:12,backgroundColor:colors.lightBlue,alignItems:"center",justifyContent:"center",marginRight:11},name:{fontWeight:"800",color:colors.text},desc:{fontSize:10,lineHeight:15,color:colors.secondary,marginTop:3},note:{marginTop:10,padding:15,borderRadius:15,backgroundColor:colors.lightBlue},noteT:{fontSize:11,lineHeight:16,color:colors.deepBlue}});
