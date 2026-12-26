import {useEffect,useMemo,useState}from"react";
import{AppState,Platform,Pressable,ScrollView,StyleSheet,Text,View}from"react-native";
import{Ionicons}from"@expo/vector-icons";
import{useSafeAreaInsets}from"react-native-safe-area-context";
import{ useTheme, ThemeColors }from"@/constants/theme";
import{formatINR, hasNonInrRecords, isExpenseCashflowTransaction, isIncomeCashflowTransaction, parseLedgerDate, round2, summarizeCashflowPeriod}from"@/lib/finance";
import { CurrencyNotice } from "@/components/CurrencyNotice";
import{safeGoBack}from"@/lib/navigationBack";
import{
  compareMonths,
  monthLabel,
  recurringExpenseTotal,
  shiftMonth
}from"@/lib/reports";
import{useFinanceStore}from"@/lib/store";
import{FinancialReportBrief, generateExecutiveFinancialReport}from"@/lib/advisorService";

export default function Reports(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const transactions=useFinanceStore(s=>s.transactions);
  const accounts=useFinanceStore(s=>s.accounts);
  const holdings=useFinanceStore(s=>s.holdings);
  const goals=useFinanceStore(s=>s.goals);
  const hideBalances=useFinanceStore(s=>s.hideBalances);
  const[month,setMonth]=useState(new Date());
  const [today,setToday]=useState(()=>new Date().toDateString());
  useEffect(()=>{
    const refresh=()=>setToday(new Date().toDateString());
    const timer=setInterval(refresh,60_000);
    const sub=AppState.addEventListener("change",state=>{if(state==="active")refresh();});
    return ()=>{clearInterval(timer);sub.remove();};
  },[]);
  const[period,setPeriod]=useState<"daily"|"weekly"|"monthly"|"annual">("monthly");
  const[aiBrief,setAiBrief]=useState<FinancialReportBrief|null>(null);
  const[aiLoading,setAiLoading]=useState(false);
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const report=useMemo(
    ()=>compareMonths(transactions,month),
    [transactions,month]
  );

  const periodRange=useMemo(()=>{
    const now=new Date(today);
    const start=new Date(now.getFullYear(),now.getMonth(),now.getDate(),0,0,0,0);
    const end=new Date(now.getFullYear(),now.getMonth(),now.getDate(),23,59,59,999);
    if(period==="weekly") start.setDate(start.getDate()-6);
    if(period==="annual") start.setMonth(0,1);
    return {start,end};
  },[period,today]);

  const periodStats=useMemo(()=>{
    const {start,end}=periodRange;
    const matching=transactions.filter((t)=>{
      const d=parseLedgerDate(t.date);
      if(!d)return false;
      if(period==="monthly"){
        return d.getFullYear()===month.getFullYear()&&d.getMonth()===month.getMonth();
      }
      return d.getTime()>=start.getTime()&&d.getTime()<=end.getTime();
    });
    const summary=summarizeCashflowPeriod(matching);
    const income=summary.income;
    const expenses=summary.expenses;
    const savings=round2(income-expenses);
    const rate=income>0?((savings/income)*100):0;
    const categories=Object.entries(summary.byCategory)
      .sort((a,b)=>b[1]-a[1])
      .map(([category,amount])=>({
        category,
        amount:round2(amount),
        percent:expenses>0?(amount/expenses)*100:0
      }));
    const accountExpenses=Object.entries(summary.byAccount)
      .sort((a,b)=>b[1]-a[1])
      .map(([accountId,amount])=>({accountId,amount:round2(amount)}));
    const incomeCount=matching.filter((t)=>isIncomeCashflowTransaction(t)).length;
    const expenseCount=matching.filter((t)=>isExpenseCashflowTransaction(t)).length;
    return{
      income,
      expenses,
      savings,
      rate,
      count:matching.length,
      incomeCount,
      expenseCount,
      categories,
      accountExpenses,
      holdingsValue:round2(holdings.reduce((s,h)=>s+(h.quantity*h.currentPrice),0)),
      goalsSaved:round2(goals.reduce((s,g)=>s+g.current,0)),
      goalsTarget:round2(goals.reduce((s,g)=>s+g.target,0)),
    };
  },[transactions,period,month,periodRange,holdings,goals]);

  const recurring=useMemo(
    ()=>recurringExpenseTotal(
      transactions,
      month,
      period==="monthly"?undefined:periodRange
    ),
    [transactions,month,period,periodRange]
  );

  const accountNames=useMemo(
    ()=>Object.fromEntries(
      accounts.map(a=>[a.id,a.name])
    ),
    [accounts]
  );

  const previous=()=>{
    setAiBrief(null);
    setMonth(current=>shiftMonth(current,-1));
  };

  const next=()=>{
    setAiBrief(null);
    const now=new Date();
    setMonth(current=>{
      const candidate=shiftMonth(current,1);

      if(
        candidate.getFullYear()>now.getFullYear()||
        (
          candidate.getFullYear()===now.getFullYear()&&
          candidate.getMonth()>now.getMonth()
        )
      ){
        return current;
      }

      return candidate;
    });
  };

  const changeText=(value:number|null)=>{
    if(value===null)return "—";
    return `${value>=0?"+":""}${value.toFixed(1)}%`;
  };

  return(
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 70,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >

        <View style={s.head}>
          <Pressable
            style={s.backBtn}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            onPress={() => safeGoBack("/finance-more")}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={{flex:1, marginLeft: 12}}>
            <Text style={s.title}>Reports</Text>
            <Text style={s.sub}>
              Understand where your money went and how you saved.
            </Text>
          </View>
        </View>

          {hasNonInrRecords(accounts, holdings, transactions) && <CurrencyNotice />}
          {/* PERIOD SWITCHER */}
        <View style={s.periodBar}>
          {(["daily","weekly","monthly","annual"] as const).map((item)=>{
            const active=period===item;
            return(
              <Pressable key={item} style={[s.periodPill,active&&s.periodPillActive]} onPress={()=>setPeriod(item)}>
                <Text style={[s.periodText,active&&s.periodTextActive]}>
                  {item.charAt(0).toUpperCase()+item.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* MONTH SELECTOR */}
        {period==="monthly" && (
        <View style={s.monthBar}>
          <Pressable style={s.monthButton} onPress={previous}>
            <Ionicons
              name="chevron-back"
              size={20}
              color={colors.text}
            />
          </Pressable>

          <View style={s.monthCenter}>
            <Text style={s.monthLabel}>
              {monthLabel(month)}
            </Text>
            <Text style={s.monthHint}>
              Monthly financial summary
            </Text>
          </View>

          <Pressable style={s.monthButton} onPress={next}>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.text}
            />
          </Pressable>
        </View>
        )}

        {/* CORE METRICS */}
        <View style={s.grid}>
          <View style={s.box}>
            <Text style={s.label}>{period.toUpperCase()} INCOME</Text>
            <Text style={s.income}>
              {mask(period==="monthly"?report.current.income:periodStats.income)}
            </Text>
          </View>

          <View style={s.box}>
            <Text style={s.label}>{period.toUpperCase()} EXPENSES</Text>
            <Text style={s.expense}>
              {mask(period==="monthly"?report.current.expenses:periodStats.expenses)}
            </Text>
          </View>
        </View>

        {/* SAVINGS */}
        <View style={s.hero}>
          <View style={s.heroTop}>
            <View>
              <Text style={s.labelLight}>NET SAVING ({period.toUpperCase()})</Text>
              <Text style={s.heroValue}>
                {mask(period==="monthly"?report.current.savings:periodStats.savings)}
              </Text>
              <Text style={[s.rateLabel,{marginTop:6}]}>
                Goals saved: {mask(periodStats.goalsSaved)} / {mask(periodStats.goalsTarget)} · Holdings: {mask(periodStats.holdingsValue)}
              </Text>
            </View>

            <View style={s.rateBadge}>
              <Text style={s.rateValue}>
                {(period==="monthly"?report.current.savingsRate:periodStats.rate).toFixed(1)}%
              </Text>
              <Text style={s.rateLabel}>saved</Text>
            </View>
          </View>
        </View>

        {/* MONTH COMPARISON */}
        {period==="monthly" && (
        <>
        <Text style={s.section}>Compared with last month</Text>

        <View style={s.compareGrid}>

          <View style={s.compareCard}>
            <Text style={s.compareLabel}>Income</Text>
            <Text style={s.compareValue}>
              {changeText(report.incomeChange)}
            </Text>
            <Text style={s.compareMeta}>
              {mask(report.previous.income)} previous
            </Text>
          </View>

          <View style={s.compareCard}>
            <Text style={s.compareLabel}>Expenses</Text>
            <Text style={s.compareValue}>
              {changeText(report.expenseChange)}
            </Text>
            <Text style={s.compareMeta}>
              {mask(report.previous.expenses)} previous
            </Text>
          </View>

          <View style={s.compareCard}>
            <Text style={s.compareLabel}>Savings</Text>
            <Text style={s.compareValue}>
              {changeText(report.savingsChange)}
            </Text>
            <Text style={s.compareMeta}>
              {mask(report.previous.savings)} previous
            </Text>
          </View>

        </View>
        </>
        )}

        {/* TRANSACTION SUMMARY */}
        <Text style={s.section}>Activity ({period})</Text>

        <View style={s.activityCard}>
          <View style={s.activityItem}>
            <Text style={s.activityNumber}>
              {period==="monthly"?report.current.transactionCount:periodStats.count}
            </Text>
            <Text style={s.activityLabel}>transactions</Text>
          </View>

          <View style={s.divider}/>

          <View style={s.activityItem}>
            <Text style={s.activityNumber}>
              {period==="monthly"?report.current.incomeTransactionCount:periodStats.incomeCount}
            </Text>
            <Text style={s.activityLabel}>income events</Text>
          </View>

          <View style={s.divider}/>

          <View style={s.activityItem}>
            <Text style={s.activityNumber}>
              {period==="monthly"?report.current.expenseTransactionCount:periodStats.expenseCount}
            </Text>
            <Text style={s.activityLabel}>expense events</Text>
          </View>
        </View>

        {/* CATEGORIES */}
        <Text style={s.section}>Spending by category</Text>

        {(period==="monthly"?report.current.categories:periodStats.categories).length===0?(
          <View style={s.empty}>
            <Ionicons
              name="pie-chart-outline"
              size={30}
              color={colors.primary}
            />
            <Text style={s.emptyTitle}>
              No spending yet
            </Text>
            <Text style={s.emptyText}>
              Expense categories will appear here when you record spending.
            </Text>
          </View>
        ):(
          (period==="monthly"?report.current.categories:periodStats.categories).slice(0,8).map((item,index)=>(
            <View style={s.categoryCard} key={item.category}>

              <View style={s.categoryTop}>
                <View style={s.rank}>
                  <Text style={s.rankText}>
                    {index+1}
                  </Text>
                </View>

                <Text style={s.categoryName}>
                  {item.category}
                </Text>

                <Text style={s.categoryAmount}>
                  {mask(item.amount)}
                </Text>
              </View>

              <View style={s.barTrack}>
                <View
                  style={[
                    s.bar,
                    {width:`${Math.min(item.percent,100)}%`}
                  ]}
                />
              </View>

              <Text style={s.percent}>
                {item.percent.toFixed(1)}% of spending
              </Text>

            </View>
          ))
        )}

        {/* RECURRING */}
        <Text style={s.section}>Recurring spending</Text>

        <View style={s.recurringCard}>
          <View style={s.recurringIcon}>
            <Ionicons
              name="repeat-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <View style={{flex:1}}>
            <Text style={s.recurringTitle}>
              Recurring expenses
            </Text>
            <Text style={s.recurringMeta}>
              {period==="daily"
                ?"Money spent from recurring rules today"
                :period==="weekly"
                  ?"Money spent from recurring rules in the last 7 days"
                  :period==="annual"
                    ?"Money spent from recurring rules this year"
                    :"Money spent from recurring rules this month"}
            </Text>
          </View>

          <Text style={s.recurringAmount}>
            {mask(recurring)}
          </Text>
        </View>

        {/* ACCOUNT BREAKDOWN */}
        <Text style={s.section}>Spending by account</Text>

        {(period==="monthly"?report.current.accountExpenses:periodStats.accountExpenses).length===0?(
          <View style={s.emptySmall}>
            <Text style={s.emptyText}>
              No account spending for this period.
            </Text>
          </View>
        ):(
          (period==="monthly"?report.current.accountExpenses:periodStats.accountExpenses).map(item=>(
            <View style={s.accountCard} key={item.accountId}>
              <View style={s.accountIcon}>
                <Ionicons
                  name="wallet-outline"
                  size={18}
                  color={colors.primary}
                />
              </View>

              <View style={{flex:1}}>
                <Text style={s.accountName}>
                  {accountNames[item.accountId]||"Unknown account"}
                </Text>
              </View>

              <Text style={s.accountAmount}>
                {mask(item.amount)}
              </Text>
            </View>
          ))
        )}

        <View style={[s.accountCard, { flexDirection: "column", alignItems: "stretch", marginTop: 14, padding: 16 }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.accountName}>Executive Financial Brief</Text>
              <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 2 }}>
                Generate a concise summary using anonymized aggregate totals
              </Text>
            </View>
            <Pressable
              style={{
                backgroundColor: colors.primary,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
                opacity: aiLoading ? 0.6 : 1,
              }}
              disabled={aiLoading}
              onPress={() => {
                setAiLoading(true);
                const periodText =
                  period === "monthly"
                    ? monthLabel(month)
                    : period === "daily"
                    ? "Today"
                    : period === "weekly"
                    ? "Past 7 Days"
                    : `${month.getFullYear()} Annual`;
                void generateExecutiveFinancialReport(useFinanceStore.getState(), periodText)
                  .then((brief) => setAiBrief(brief))
                  .finally(() => setAiLoading(false));
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "800", color: colors.onPrimary }}>
                {aiLoading ? "Generating…" : aiBrief ? "Refresh Brief" : "Generate Brief"}
              </Text>
            </Pressable>
          </View>

          {aiBrief ? (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "900", color: colors.primary }}>
                {aiBrief.title} · {aiBrief.provider === "live" ? "Live Brief" : "On-Device"}
              </Text>
              {aiBrief.highlights.map((h, i) => (
                <Text key={`h-${i}`} style={{ fontSize: 12, color: colors.text, lineHeight: 17 }}>
                  • {hideBalances ? h.replace(/₹[\d,]+(?:\.\d+)?/g, "••••••") : h}
                </Text>
              ))}
              {aiBrief.risks.length > 0 && (
                <>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: colors.red, marginTop: 4 }}>RISKS & WATCHOUTS</Text>
                  {aiBrief.risks.map((r, i) => (
                    <Text key={`r-${i}`} style={{ fontSize: 11.5, color: colors.secondary, lineHeight: 16 }}>
                      • {hideBalances ? r.replace(/₹[\d,]+(?:\.\d+)?/g, "••••••") : r}
                    </Text>
                  ))}
                </>
              )}
              {aiBrief.nextActions.length > 0 && (
                <>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: colors.green, marginTop: 4 }}>NEXT ACTIONS</Text>
                  {aiBrief.nextActions.map((a, i) => (
                    <Text key={`a-${i}`} style={{ fontSize: 11.5, color: colors.secondary, lineHeight: 16 }}>
                      • {hideBalances ? a.replace(/₹[\d,]+(?:\.\d+)?/g, "••••••") : a}
                    </Text>
                  ))}
                </>
              )}
              <Text style={{ fontSize: 10, color: colors.muted, lineHeight: 14 }}>{aiBrief.disclaimer}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.note}>
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={colors.primary}
          />

          <Text style={s.noteText}>
            Reports are calculated locally from your FinanceOS records.
            No analytics service is used by this screen.
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen:{
    flex:1,
    backgroundColor:colors.background
  },

  content:{
    padding:20,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  head:{
    flexDirection:"row",
    alignItems:"center",
    marginBottom:20
  },

  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  sub:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4,
    marginBottom:18
  },

  monthBar:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:8,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:10,
    borderWidth:1,
    borderColor:colors.border,
  },

  monthButton:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center"
  },

  monthCenter:{
    flex:1,
    alignItems:"center"
  },

  monthLabel:{
    fontSize:16,
    fontWeight:"900",
    color:colors.text
  },

  monthHint:{
    fontSize:10,
    color:colors.secondary,
    marginTop:2
  },

  grid:{
    flexDirection:"row",
    gap:9
  },

  box:{
    flex:1,
    backgroundColor:colors.card,
    borderRadius:16,
    padding:16,
    borderWidth:1,
    borderColor:colors.border,
  },

  label:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.secondary
  },

  income:{
    fontSize:19,
    fontWeight:"900",
    color:colors.primary,
    marginTop:7
  },

  expense:{
    fontSize:19,
    fontWeight:"900",
    color:colors.red,
    marginTop:7
  },

  hero:{
    backgroundColor:colors.heroBg,
    borderRadius:20,
    padding:20,
    marginTop:9
  },

  heroTop:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  labelLight:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.heroSubText
  },

  heroValue:{
    fontSize:29,
    fontWeight:"900",
    color:colors.heroText,
    marginTop:5
  },

  rateBadge:{
    backgroundColor:"rgba(255,255,255,.12)",
    borderRadius:14,
    paddingHorizontal:13,
    paddingVertical:9,
    alignItems:"center"
  },

  rateValue:{
    fontSize:17,
    fontWeight:"900",
    color:colors.heroText
  },

  rateLabel:{
    fontSize:9,
    color:colors.heroSubText,
    marginTop:1
  },

  section:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text,
    marginTop:24,
    marginBottom:9
  },

  compareGrid:{
    flexDirection:"row",
    gap:7
  },

  compareCard:{
    flex:1,
    backgroundColor:colors.card,
    borderRadius:15,
    padding:13,
    borderWidth:1,
    borderColor:colors.border
  },

  compareLabel:{
    fontSize:10,
    fontWeight:"800",
    color:colors.secondary
  },

  compareValue:{
    fontSize:16,
    fontWeight:"900",
    color:colors.primary,
    marginTop:7
  },

  compareMeta:{
    fontSize:9,
    color:colors.secondary,
    marginTop:4
  },

  activityCard:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:16,
    flexDirection:"row",
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  activityItem:{
    flex:1,
    alignItems:"center"
  },

  activityNumber:{
    fontSize:20,
    fontWeight:"900",
    color:colors.text
  },

  activityLabel:{
    fontSize:9,
    color:colors.secondary,
    marginTop:3,
    textAlign:"center"
  },

  divider:{
    width:1,
    height:35,
    backgroundColor:colors.border
  },

  categoryCard:{
    backgroundColor:colors.card,
    borderRadius:15,
    padding:14,
    marginBottom:7,
    borderWidth:1,
    borderColor:colors.border
  },

  categoryTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  rank:{
    width:30,
    height:30,
    borderRadius:10,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:10
  },

  rankText:{
    fontWeight:"900",
    color:colors.primary
  },

  categoryName:{
    flex:1,
    fontWeight:"800",
    color:colors.text
  },

  categoryAmount:{
    fontWeight:"900",
    color:colors.text
  },

  barTrack:{
    height:7,
    backgroundColor:colors.background,
    borderRadius:10,
    marginTop:11,
    overflow:"hidden"
  },

  bar:{
    height:"100%",
    backgroundColor:colors.primary,
    borderRadius:10
  },

  percent:{
    fontSize:9,
    color:colors.secondary,
    marginTop:5
  },

  recurringCard:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  recurringIcon:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  recurringTitle:{
    fontWeight:"900",
    color:colors.text
  },

  recurringMeta:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  recurringAmount:{
    fontWeight:"900",
    color:colors.text
  },

  accountCard:{
    backgroundColor:colors.card,
    borderRadius:15,
    padding:14,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:7,
    borderWidth:1,
    borderColor:colors.border
  },

  accountIcon:{
    width:38,
    height:38,
    borderRadius:11,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  accountName:{
    fontWeight:"800",
    color:colors.text
  },

  accountAmount:{
    fontWeight:"900",
    color:colors.text
  },

  empty:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:22,
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  emptyTitle:{
    fontWeight:"900",
    fontSize:15,
    color:colors.text,
    marginTop:8
  },

  emptyText:{
    fontSize:11,
    color:colors.secondary,
    textAlign:"center",
    marginTop:4,
    lineHeight:16
  },

  emptySmall:{
    backgroundColor:colors.card,
    borderRadius:15,
    padding:17,
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  note:{
    marginTop:18,
    backgroundColor:colors.lightBlue,
    borderRadius:15,
    padding:14,
    flexDirection:"row",
    gap:10
  },

  noteText:{
    flex:1,
    fontSize:11,
    lineHeight:16,
    color:colors.onLightBlue
  },
  periodBar:{
    flexDirection:"row",
    gap:8,
    marginBottom:12
  },
  periodPill:{
    flex:1,
    paddingVertical:8,
    borderRadius:10,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center"
  },
  periodPillActive:{
    backgroundColor:colors.lightBlue,
    borderColor:colors.primary
  },
  periodText:{
    fontSize:11.5,
    fontWeight:"700",
    color:colors.secondary
  },
  periodTextActive:{
    color:colors.primary,
    fontWeight:"800"
  }
});
