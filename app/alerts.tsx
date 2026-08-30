import{ScrollView,StyleSheet,Text,View,Pressable, RefreshControl}from"react-native";import{useState}from"react";import{Ionicons}from"@expo/vector-icons";import{colors}from"@/constants/theme";import{formatINR}from"@/lib/finance";import{useFinanceStore}from"@/lib/store";
export default function Alerts(){
const[refreshing,setRefreshing]=useState(false);const{alerts,refreshAlerts,markAlertRead}=useFinanceStore();const refresh=async()=>{
  if(refreshing)return;
  setRefreshing(true);
  try{
    await refreshAlerts();
  }finally{
    setRefreshing(false);
  }
};
return <ScrollView style={s.screen} contentContainerStyle={s.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
        />
      }><View style={s.head}><View><Text style={s.title}>Alerts</Text><Text style={s.sub}>Important changes and unusual activity.</Text></View>
</View>{alerts.map(a=><Pressable key={a.id} onPress={()=>markAlertRead(a.id)} style={[s.card,!a.read&&s.unread]}><View style={[s.icon,{backgroundColor:a.severity==="critical"?colors.lightRed:colors.lightBlue}]}><Ionicons name={a.severity==="critical"?"alert-circle-outline":"warning-outline"} size={20} color={a.severity==="critical"?colors.red:colors.primary}/></View><View style={{flex:1}}><Text style={s.name}>{a.title}</Text><Text style={s.msg}>{a.message}</Text><Text style={s.meta}>{new Date(a.createdAt).toLocaleString("en-IN")}</Text></View></Pressable>)}{!alerts.length&&<View style={s.empty}><Ionicons name="checkmark-circle-outline" size={34} color={colors.primary}/><Text style={s.emptyT}>No alerts</Text><Text style={s.msg}>Everything looks quiet right now.</Text></View>}</ScrollView>}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:20,paddingTop:58,paddingBottom:50},head:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},title:{fontSize:30,fontWeight:"900",color:colors.text},sub:{fontSize:13,color:colors.secondary,marginTop:4,marginBottom:18},card:{backgroundColor:"#fff",borderRadius:17,padding:15,flexDirection:"row",marginBottom:8},unread:{borderWidth:1,borderColor:colors.lightBlue},icon:{width:42,height:42,borderRadius:13,alignItems:"center",justifyContent:"center",marginRight:12},name:{fontWeight:"900",color:colors.text},msg:{fontSize:12,color:colors.secondary,lineHeight:17,marginTop:4},meta:{fontSize:9,color:colors.muted,marginTop:5},empty:{backgroundColor:"#fff",borderRadius:18,padding:25,alignItems:"center"},emptyT:{fontSize:18,fontWeight:"900",color:colors.text,marginTop:8}});
