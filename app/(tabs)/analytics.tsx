import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";
import { formatINR, monthlyCashFlow } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";

export default function Analytics(){
 const {transactions}=useFinanceStore(); const cf=monthlyCashFlow(transactions);
 const rate=cf.income?Math.max(0,(cf.income-cf.expenses)/cf.income):0;
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
  <Text style={s.title}>Analytics</Text><Text style={s.subtitle}>Understand your money, not just your balance.</Text>
  <View style={s.card}><Text style={s.label}>SAVINGS RATE</Text><Text style={s.big}>{Math.round(rate*100)}%</Text><View style={s.track}><View style={[s.fill,{width:`${rate*100}%`}]} /></View></View>
  <View style={s.row}><View style={s.small}><Text style={s.label}>INCOME</Text><Text style={[s.metric,{color:colors.green}]}>{formatINR(cf.income)}</Text></View><View style={s.small}><Text style={s.label}>EXPENSES</Text><Text style={[s.metric,{color:colors.red}]}>{formatINR(cf.expenses)}</Text></View></View>
  <View style={s.card}><Text style={s.section}>Spending categories</Text>{["Food","Shopping","Transport","Education","Subscriptions"].map((x,i)=><View style={s.category} key={x}><Text style={s.catName}>{x}</Text><Text style={s.catValue}>{[32,24,18,15,11][i]}%</Text></View>)}</View>
 </ScrollView>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:20,paddingTop:58,paddingBottom:40},title:{fontSize:30,fontWeight:"900",color:colors.text},subtitle:{fontSize:13,color:colors.secondary,marginTop:4,marginBottom:18},card:{backgroundColor:"#fff",borderRadius:18,padding:19,marginBottom:12},label:{fontSize:10,fontWeight:"800",letterSpacing:1,color:colors.secondary},big:{fontSize:34,fontWeight:"900",color:colors.text,marginTop:5},track:{height:9,backgroundColor:colors.lightBlue,borderRadius:9,marginTop:14,overflow:"hidden"},fill:{height:"100%",backgroundColor:colors.primary},row:{flexDirection:"row",gap:12},small:{flex:1,backgroundColor:"#fff",borderRadius:18,padding:18},metric:{fontSize:18,fontWeight:"900",marginTop:7},section:{fontSize:17,fontWeight:"800",color:colors.text,marginBottom:14},category:{flexDirection:"row",justifyContent:"space-between",paddingVertical:11,borderBottomWidth:1,borderBottomColor:colors.border},catName:{fontWeight:"700",color:colors.text},catValue:{fontWeight:"800",color:colors.primary}});
