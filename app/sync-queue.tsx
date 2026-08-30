import{useEffect,useState}from"react";
import{Pressable,ScrollView,StyleSheet,Text,View, RefreshControl}from"react-native";
import{Ionicons}from"@expo/vector-icons";
import{colors}from"@/constants/theme";
import{loadSyncQueue,SyncOperation}from"@/lib/syncQueue";
import{processSyncQueue}from"@/lib/syncEngine";

export default function SyncQueue(){
 const[q,setQ]=useState<SyncOperation[]>([]),[busy,setBusy]=useState(false);
 const refresh=async()=>setQ(await loadSyncQueue());
 useEffect(()=>{void refresh()},[]);
 const retry=async()=>{setBusy(true);await processSyncQueue();await refresh();setBusy(false)};
 return <ScrollView style={s.v} contentContainerStyle={s.c}
      refreshControl={
        <RefreshControl
          refreshing={busy}
          onRefresh={retry}
        />
      }><View style={s.head}><View><Text style={s.t}>Sync Queue</Text><Text style={s.sub}>Offline changes waiting to reach your cloud backup.</Text></View>
</View>{q.map(x=><View style={s.card} key={x.id}><View style={s.icon}><Ionicons name={x.action==="delete"?"trash-outline":"cloud-upload-outline"} size={19} color={colors.primary}/></View><View style={{flex:1}}><Text style={s.name}>{x.entity} · {x.action}</Text><Text style={s.meta}>Attempts {x.attempts} · {new Date(x.createdAt).toLocaleString("en-IN")}</Text>{x.lastError?<Text style={s.error}>{x.lastError}</Text>:null}</View></View>)}{!q.length&&<View style={s.empty}><Ionicons name="checkmark-circle-outline" size={32} color={colors.primary}/><Text style={s.emptyT}>Queue is clear</Text><Text style={s.meta}>No pending cloud changes.</Text></View>}</ScrollView>}
const s=StyleSheet.create({v:{flex:1,backgroundColor:colors.background},c:{padding:20,paddingTop:58,paddingBottom:50},head:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},t:{fontSize:30,fontWeight:"900",color:colors.text},sub:{fontSize:13,color:colors.secondary,marginTop:4,marginBottom:18},card:{backgroundColor:"#fff",borderRadius:16,padding:14,flexDirection:"row",marginBottom:8},icon:{width:40,height:40,borderRadius:12,backgroundColor:colors.lightBlue,alignItems:"center",justifyContent:"center",marginRight:11},name:{fontWeight:"800",color:colors.text},meta:{fontSize:10,color:colors.secondary,marginTop:3},error:{fontSize:10,color:colors.red,marginTop:4},empty:{backgroundColor:"#fff",borderRadius:18,padding:25,alignItems:"center"},emptyT:{fontWeight:"900",fontSize:18,color:colors.text,marginTop:8}});
