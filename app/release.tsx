import{ScrollView,StyleSheet,Text,View}from"react-native";
import{Ionicons}from"@expo/vector-icons";
import{colors}from"@/constants/theme";

const groups=[
 ["Build","Install dependencies","Run typecheck","Run Jest","Create Android build","Create iOS build"],
 ["Auth","Email verification","Password reset","Sign out/in","Two-account isolation"],
 ["Data","Import/export","Offline queue","Conflict handling","Realtime"],
 ["Security","RLS audit","Secret audit","Provider consent review","Device biometric test"]
];
export default function Release(){return <ScrollView style={s.v} contentContainerStyle={s.c}><Text style={s.t}>Release Candidate</Text><Text style={s.sub}>Final checklist. Items are intentionally unchecked until verified in the real environment.</Text>{groups.map(([title,...items])=><View style={s.group} key={title}><Text style={s.gt}>{title}</Text>{items.map(x=><View style={s.row} key={x}><Ionicons name="square-outline" size={20} color={colors.muted}/><Text style={s.name}>{x}</Text></View>)}</View>)}<View style={s.note}><Ionicons name="shield-checkmark-outline" size={18} color={colors.primary}/><Text style={s.noteText}>Do not mark release checks complete based on static code alone. Verify them with the actual Expo/Supabase environment and real devices.</Text></View></ScrollView>}
const s=StyleSheet.create({v:{flex:1,backgroundColor:colors.background},c:{padding:20,paddingTop:58,paddingBottom:50},t:{fontSize:30,fontWeight:"900",color:colors.text},sub:{fontSize:13,lineHeight:18,color:colors.secondary,marginTop:4,marginBottom:18},group:{marginBottom:12},gt:{fontSize:17,fontWeight:"900",color:colors.text,marginBottom:7},row:{backgroundColor:"#fff",borderRadius:14,padding:14,flexDirection:"row",alignItems:"center",gap:10,marginBottom:6},name:{fontWeight:"700",color:colors.text},note:{marginTop:5,padding:15,borderRadius:16,backgroundColor:colors.lightBlue,flexDirection:"row",gap:10},noteText:{flex:1,fontSize:11,lineHeight:16,color:colors.deepBlue}});
