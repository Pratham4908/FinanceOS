import {useMemo} from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";

import {colors} from "@/constants/theme";
import {
  formatINR,
  monthlyCashFlow,
  netWorth,
  totalAssets,
  totalLiabilities
} from "@/lib/finance";
import {budgetStatus} from "@/lib/budget";
import {generateInsights} from "@/lib/insights";
import {useFinanceStore} from "@/lib/store";

export default function Home(){

  console.log("FINANCE HOME MOUNTED");

  console.log("FINANCE HOME STORE READ START");

  const {
    accounts,
    transactions,
    assets,
    liabilities,
    goals,
    budgets,
    holdings,
    recurring,
    alerts,
    refreshTransactions,
    refreshAccounts
  }=useFinanceStore();

  console.log("FINANCE HOME STORE READ DONE", {
    accounts: accounts?.length,
    transactions: transactions?.length,
    assets: assets?.length,
    liabilities: liabilities?.length,
    goals: goals?.length,
    budgets: budgets?.length,
    holdings: holdings?.length,
    recurring: recurring?.length,
    alerts: alerts?.length
  });

  const [refreshing,setRefreshing]=require("react").useState(false);

  const refresh=async()=>{
    setRefreshing(true);
    try{
      await Promise.all([
        refreshTransactions(),
        refreshAccounts()
      ]);
    }finally{
      setRefreshing(false);
    }
  };

  console.log("FINANCE HOME BEFORE METRICS");

  const metrics=useMemo(()=>{

    const nw=netWorth(
      accounts,
      assets,
      liabilities
    );

    const assetsTotal=totalAssets(
      accounts,
      assets
    );

    const liabilitiesTotal=totalLiabilities(
      accounts,
      liabilities
    );

    const cf=monthlyCashFlow(
      transactions,
      new Date()
    );

    const savings=cf.income-cf.expenses;

    const savingsRate=cf.income
      ? savings/cf.income*100
      : 0;

    const investmentValue=holdings.reduce(
      (sum,h)=>sum+h.quantity*h.currentPrice,
      0
    );

    const cash=accounts
      .filter(a=>a.type!=="credit_card")
      .reduce(
        (sum,a)=>sum+Math.max(a.balance,0),
        0
      );

    return {
      nw,
      assetsTotal,
      liabilitiesTotal,
      income:cf.income,
      expenses:cf.expenses,
      savings,
      savingsRate,
      investmentValue,
      cash
    };

  },[
    accounts,
    assets,
    liabilities,
    transactions,
    holdings
  ]);

  console.log("FINANCE HOME AFTER METRICS", metrics);

  const budgetSummary=useMemo(()=>{

    const statuses=budgets.map(
      b=>budgetStatus(b,transactions)
    );

    const totalLimit=budgets.reduce(
      (sum,b)=>sum+b.monthlyLimit,
      0
    );

    const spent=statuses.reduce(
      (sum,x)=>sum+x.spent,
      0
    );

    const over=statuses.filter(
      x=>x.over
    ).length;

    const watch=statuses.filter(
      x=>x.forecast==="watch"
    ).length;

    const forecastOver=statuses.filter(
      x=>x.forecast==="over"
    ).length;

    return {
      totalLimit,
      spent,
      remaining:totalLimit-spent,
      over,
      watch,
      forecastOver
    };

  },[budgets,transactions]);

  console.log("FINANCE HOME AFTER BUDGET", budgetSummary);

  const insight=useMemo(
    ()=>generateInsights(transactions)[0],
    [transactions]
  );

  console.log("FINANCE HOME AFTER INSIGHT", insight);

  const topGoal=useMemo(
    ()=>goals
      .slice()
      .sort(
        (a,b)=>
          (b.target?b.current/b.target:0)-
          (a.target?a.current/a.target:0)
      )[0],
    [goals]
  );

  console.log("FINANCE HOME AFTER GOAL", topGoal);

  const upcomingRecurring=useMemo(()=>{

    const now=Date.now();

    return recurring
      .filter(r=>r.active)
      .sort(
        (a,b)=>
          +new Date(a.nextRun)-
          +new Date(b.nextRun)
      )
      .filter(
        r=>+new Date(r.nextRun)>=now
      )
      .slice(0,3);

  },[recurring]);

  console.log("FINANCE HOME AFTER RECURRING", upcomingRecurring);

  const recent=transactions
    .slice()
    .sort(
      (a,b)=>
        +new Date(b.date)-
        +new Date(a.date)
    )
    .slice(0,5);

  console.log("FINANCE HOME AFTER RECENT");

  const unreadAlerts=alerts.filter(
    a=>!a.read
  );

  console.log("FINANCE HOME BEFORE HEALTH");

  const healthScore=useMemo(()=>{

    let score=50;

    if(metrics.savingsRate>=30)score+=20;
    else if(metrics.savingsRate>=15)score+=10;
    else if(metrics.savingsRate<0)score-=15;

    if(budgetSummary.over===0)score+=10;
    else score-=Math.min(
      15,
      budgetSummary.over*5
    );

    if(metrics.liabilitiesTotal===0)score+=10;

    if(metrics.investmentValue>0)score+=5;

    if(goals.length>0)score+=5;

    return Math.max(
      0,
      Math.min(100,score)
    );

  },[
    metrics.savingsRate,
    metrics.liabilitiesTotal,
    metrics.investmentValue,
    budgetSummary.over,
    goals.length
  ]);

  console.log("FINANCE HOME AFTER HEALTH", healthScore);

  const moneyColor=
    metrics.savings>=0
      ? colors.primary
      : colors.red;

  return(
    <View style={s.screen}>

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
      >

        <View style={s.header}>

          <View>
            <Text style={s.kicker}>
              FINANCE OS
            </Text>

            <Text style={s.title}>
              Your financial command center
            </Text>

            <Text style={s.sub}>
              Everything important, at a glance.
            </Text>
          </View>

          <Pressable
            style={s.alertButton}
            onPress={()=>router.push("/alerts")}
          >
            <Ionicons
              name="notifications-outline"
              size={21}
              color={colors.text}
            />

            {unreadAlerts.length>0&&(
              <View style={s.alertDot}>
                <Text style={s.alertDotText}>
                  {Math.min(
                    unreadAlerts.length,
                    9
                  )}
                </Text>
              </View>
            )}

          </Pressable>

        </View>

        <View style={s.hero}>

          <View style={s.heroTop}>
            <View>
              <Text style={s.heroLabel}>
                NET WORTH
              </Text>

              <Text style={s.heroValue}>
                {formatINR(metrics.nw)}
              </Text>
            </View>

            <View style={s.scoreCircle}>
              <Text style={s.scoreValue}>
                {healthScore}
              </Text>
              <Text style={s.scoreLabel}>
                HEALTH
              </Text>
            </View>
          </View>

          <View style={s.heroDivider}/>

          <View style={s.heroStats}>

            <View style={s.heroStat}>
              <Text style={s.heroStatLabel}>
                ASSETS
              </Text>
              <Text style={s.heroStatValue}>
                {formatINR(metrics.assetsTotal)}
              </Text>
            </View>

            <View style={s.heroStat}>
              <Text style={s.heroStatLabel}>
                LIABILITIES
              </Text>
              <Text style={s.heroStatValue}>
                {formatINR(metrics.liabilitiesTotal)}
              </Text>
            </View>

          </View>

        </View>

        <View style={s.grid}>

          <MetricCard
            icon="arrow-down-circle-outline"
            label="Income"
            value={formatINR(metrics.income)}
            tone="positive"
          />

          <MetricCard
            icon="arrow-up-circle-outline"
            label="Expenses"
            value={formatINR(metrics.expenses)}
            tone="negative"
          />

          <MetricCard
            icon="wallet-outline"
            label="Savings"
            value={formatINR(metrics.savings)}
            tone={metrics.savings>=0?"positive":"negative"}
          />

          <MetricCard
            icon="pie-chart-outline"
            label="Savings rate"
            value={`${metrics.savingsRate.toFixed(1)}%`}
            tone={metrics.savingsRate>=0?"positive":"negative"}
          />

        </View>

        <SectionHeader
          title="Financial snapshot"
        />

        <View style={s.snapshotCard}>

          <SnapshotRow
            icon="cash-outline"
            label="Available cash"
            value={formatINR(metrics.cash)}
          />

          <SnapshotRow
            icon="trending-up-outline"
            label="Investments"
            value={formatINR(metrics.investmentValue)}
          />

          <SnapshotRow
            icon="card-outline"
            label="Debt & liabilities"
            value={formatINR(metrics.liabilitiesTotal)}
          />

          <SnapshotRow
            icon="wallet-outline"
            label="Tracked assets"
            value={formatINR(metrics.assetsTotal)}
            last
          />

        </View>

        <SectionHeader
          title="Budget health"
          action="View all"
          onPress={()=>router.push("/budgets")}
        />

        <Pressable
          style={s.featureCard}
          onPress={()=>router.push("/budgets")}
        >

          <View style={s.featureTop}>

            <View style={s.featureIcon}>
              <Ionicons
                name="pie-chart-outline"
                size={21}
                color={colors.primary}
              />
            </View>

            <View style={{flex:1}}>
              <Text style={s.featureTitle}>
                {formatINR(
                  budgetSummary.spent
                )} spent
              </Text>

              <Text style={s.featureSub}>
                of {formatINR(
                  budgetSummary.totalLimit
                )} monthly budget
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color={colors.muted}
            />

          </View>

          <View style={s.progressTrack}>
            <View
              style={[
                s.progressFill,
                {
                  width:`${Math.min(
                    100,
                    budgetSummary.totalLimit
                      ? budgetSummary.spent/
                        budgetSummary.totalLimit*
                        100
                      : 0
                  )}%`,
                  backgroundColor:
                    budgetSummary.over>0
                      ? colors.red
                      : colors.primary
                }
              ]}
            />
          </View>

          <View style={s.featureBottom}>

            <Text style={s.smallStatus}>
              {budgetSummary.remaining>=0
                ? `${formatINR(
                    budgetSummary.remaining
                  )} remaining`
                : `${formatINR(
                    Math.abs(
                      budgetSummary.remaining
                    )
                  )} over`}
            </Text>

            <Text style={s.smallStatus}>
              {budgetSummary.forecastOver>0
                ? "Forecast: over"
                : budgetSummary.watch>0
                  ? "Forecast: watch"
                  : "Forecast: safe"}
            </Text>

          </View>

        </Pressable>

        <SectionHeader
          title="Goals"
          action="Manage"
          onPress={()=>router.push("/goals")}
        />

        {topGoal ? (

          <Pressable
            style={s.featureCard}
            onPress={()=>router.push("/goals")}
          >

            <View style={s.featureTop}>

              <View style={s.goalIcon}>
                <Ionicons
                  name="flag-outline"
                  size={21}
                  color={colors.primary}
                />
              </View>

              <View style={{flex:1}}>
                <Text style={s.featureTitle}>
                  {topGoal.name}
                </Text>

                <Text style={s.featureSub}>
                  {formatINR(
                    topGoal.current
                  )} of {formatINR(
                    topGoal.target
                  )}
                </Text>
              </View>

              <Text style={s.goalPct}>
                {topGoal.target
                  ? Math.round(
                    Math.min(
                      100,
                      topGoal.current/
                      topGoal.target*100
                    )
                  )
                  : 0}%
              </Text>

            </View>

            <View style={s.progressTrack}>
              <View
                style={[
                  s.progressFill,
                  {
                    width:`${Math.min(
                      100,
                      topGoal.target
                        ? topGoal.current/
                          topGoal.target*
                          100
                        : 0
                    )}%`
                  }
                ]}
              />
            </View>

          </Pressable>

        ):(
          <EmptyCard
            icon="flag-outline"
            text="Create your first financial goal"
            onPress={()=>router.push("/goals")}
          />
        )}

        <SectionHeader
          title="Investments"
          action="Portfolio"
          onPress={()=>router.push("/investments")}
        />

        <Pressable
          style={s.featureCard}
          onPress={()=>router.push("/investments")}
        >

          <View style={s.featureTop}>

            <View style={s.investIcon}>
              <Ionicons
                name="trending-up-outline"
                size={21}
                color={colors.primary}
              />
            </View>

            <View style={{flex:1}}>
              <Text style={s.featureTitle}>
                {formatINR(
                  metrics.investmentValue
                )}
              </Text>

              <Text style={s.featureSub}>
                {holdings.length} holding
                {holdings.length===1?"":"s"}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color={colors.muted}
            />

          </View>

        </Pressable>

        <SectionHeader
          title="Recurring"
          action="Manage"
          onPress={()=>router.push("/recurring")}
        />

        {upcomingRecurring.length>0 ? (

          upcomingRecurring.map(r=>(
            <Pressable
              key={r.id}
              style={s.listCard}
              onPress={()=>router.push("/recurring")}
            >

              <View style={s.listIcon}>
                <Ionicons
                  name="repeat-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>

              <View style={{flex:1}}>
                <Text style={s.listTitle}>
                  {r.name}
                </Text>

                <Text style={s.listSub}>
                  {new Date(
                    r.nextRun
                  ).toLocaleDateString("en-IN")}
                  {" · "}
                  {r.frequency}
                </Text>
              </View>

              <Text
                style={[
                  s.listAmount,
                  {
                    color:
                      r.type==="income"
                        ? colors.primary
                        : colors.text
                  }
                ]}
              >
                {r.type==="income"?"+":"-"}
                {formatINR(r.amount)}
              </Text>

            </Pressable>
          ))

        ):(
          <EmptyCard
            icon="repeat-outline"
            text="No upcoming recurring events"
            onPress={()=>router.push("/recurring")}
          />
        )}

        {insight&&(
          <>
            <SectionHeader
              title="Smart insight"
              action="Insights"
              onPress={()=>router.push("/insights")}
            />

            <Pressable
              style={[
                s.insightCard,
                {
                  borderLeftColor:
                    insight.severity==="warning"
                      ? colors.red
                      : colors.primary
                }
              ]}
              onPress={()=>router.push("/insights")}
            >

              <Ionicons
                name={
                  insight.severity==="warning"
                    ? "warning-outline"
                    : "sparkles-outline"
                }
                size={20}
                color={
                  insight.severity==="warning"
                    ? colors.red
                    : colors.primary
                }
              />

              <View style={{flex:1}}>
                <Text style={s.insightTitle}>
                  {insight.title}
                </Text>

                <Text style={s.insightText}>
                  {insight.message}
                </Text>

                {insight.amount!==undefined&&(
                  <Text style={s.insightAmount}>
                    {formatINR(
                      insight.amount
                    )}
                  </Text>
                )}

              </View>

            </Pressable>
          </>
        )}

        <SectionHeader
          title="Recent activity"
          action="Reports"
          onPress={()=>router.push("/reports")}
        />

        {recent.length>0 ? (

          recent.map(t=>{

            const positive=
              t.type==="income"||
              t.type==="refund"||
              t.type==="investment_sell";

            return(
              <View
                key={t.id}
                style={s.listCard}
              >

                <View
                  style={[
                    s.listIcon,
                    {
                      backgroundColor:
                        positive
                          ? colors.lightBlue
                          : colors.lightRed
                    }
                  ]}
                >
                  <Ionicons
                    name={
                      positive
                        ? "arrow-down-outline"
                        : "arrow-up-outline"
                    }
                    size={18}
                    color={
                      positive
                        ? colors.primary
                        : colors.red
                    }
                  />
                </View>

                <View style={{flex:1}}>
                  <Text style={s.listTitle}>
                    {t.merchant||
                      t.category||
                      "Transaction"}
                  </Text>

                  <Text style={s.listSub}>
                    {new Date(
                      t.date
                    ).toLocaleDateString("en-IN")}
                    {" · "}
                    {t.category}
                  </Text>
                </View>

                <Text
                  style={[
                    s.listAmount,
                    {
                      color:
                        positive
                          ? colors.primary
                          : colors.red
                    }
                  ]}
                >
                  {positive?"+":"-"}
                  {formatINR(t.amount)}
                </Text>

              </View>
            );

          })

        ):(
          <EmptyCard
            icon="receipt-outline"
            text="No transactions yet"
            onPress={()=>router.push("/accounts")}
          />
        )}

        <View style={s.quickSection}>

          <Text style={s.quickTitle}>
            Quick actions
          </Text>

          <View style={s.quickGrid}>

            <QuickAction
              icon="add-circle-outline"
              label="Transaction"
              onPress={()=>router.push("/accounts")}
            />

            <QuickAction
              icon="wallet-outline"
              label="Accounts"
              onPress={()=>router.push("/accounts")}
            />

            <QuickAction
              icon="pie-chart-outline"
              label="Budgets"
              onPress={()=>router.push("/budgets")}
            />

            <QuickAction
              icon="flag-outline"
              label="Goals"
              onPress={()=>router.push("/goals")}
            />

          </View>

        </View>

      </ScrollView>

    </View>
  );
}

function SectionHeader({
  title,
  action,
  onPress
}:{
  title:string;
  action?:string;
  onPress?:()=>void;
}){

  return(
    <View style={s.sectionHeader}>

      <Text style={s.sectionTitle}>
        {title}
      </Text>

      {action&&(
        <Pressable
          onPress={onPress}
          hitSlop={8}
        >
          <Text style={s.sectionAction}>
            {action}
          </Text>
        </Pressable>
      )}

    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
  tone
}:{
  icon:any;
  label:string;
  value:string;
  tone:"positive"|"negative";
}){

  return(
    <View style={s.metricCard}>

      <View style={s.metricIcon}>
        <Ionicons
          name={icon}
          size={17}
          color={
            tone==="negative"
              ? colors.red
              : colors.primary
          }
        />
      </View>

      <Text style={s.metricLabel}>
        {label}
      </Text>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          s.metricValue,
          {
            color:
              tone==="negative"
                ? colors.red
                : colors.text
          }
        ]}
      >
        {value}
      </Text>

    </View>
  );
}

function SnapshotRow({
  icon,
  label,
  value,
  last
}:{
  icon:any;
  label:string;
  value:string;
  last?:boolean;
}){

  return(
    <View
      style={[
        s.snapshotRow,
        !last&&s.snapshotBorder
      ]}
    >

      <View style={s.snapshotIcon}>
        <Ionicons
          name={icon}
          size={18}
          color={colors.primary}
        />
      </View>

      <Text style={s.snapshotLabel}>
        {label}
      </Text>

      <Text style={s.snapshotValue}>
        {value}
      </Text>

    </View>
  );
}

function EmptyCard({
  icon,
  text,
  onPress
}:{
  icon:any;
  text:string;
  onPress:()=>void;
}){

  return(
    <Pressable
      style={s.emptyCard}
      onPress={onPress}
    >

      <Ionicons
        name={icon}
        size={21}
        color={colors.muted}
      />

      <Text style={s.emptyText}>
        {text}
      </Text>

      <Ionicons
        name="chevron-forward"
        size={17}
        color={colors.muted}
      />

    </Pressable>
  );
}

function QuickAction({
  icon,
  label,
  onPress
}:{
  icon:any;
  label:string;
  onPress:()=>void;
}){

  return(
    <Pressable
      style={s.quickAction}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={21}
        color={colors.primary}
      />
      <Text style={s.quickActionText}>
        {label}
      </Text>
    </Pressable>
  );
}

const s=StyleSheet.create({

  screen:{
    flex:1,
    backgroundColor:colors.background
  },

  content:{
    padding:20,
    paddingTop:58,
    paddingBottom:110
  },

  header:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"flex-start",
    marginBottom:18
  },

  kicker:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:2,
    color:colors.primary
  },

  title:{
    fontSize:25,
    lineHeight:31,
    fontWeight:"900",
    color:colors.text,
    marginTop:4,
    maxWidth:300
  },

  sub:{
    fontSize:12,
    color:colors.secondary,
    marginTop:5
  },

  alertButton:{
    width:45,
    height:45,
    borderRadius:15,
    backgroundColor:"#fff",
    alignItems:"center",
    justifyContent:"center"
  },

  alertDot:{
    position:"absolute",
    top:6,
    right:6,
    minWidth:16,
    height:16,
    paddingHorizontal:3,
    borderRadius:8,
    backgroundColor:colors.red,
    alignItems:"center",
    justifyContent:"center"
  },

  alertDotText:{
    color:"#fff",
    fontSize:9,
    fontWeight:"900"
  },

  hero:{
    backgroundColor:colors.deepBlue,
    borderRadius:24,
    padding:20,
    marginBottom:10
  },

  heroTop:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  heroLabel:{
    color:"#DCE9FF",
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1.4
  },

  heroValue:{
    color:"#fff",
    fontSize:31,
    fontWeight:"900",
    marginTop:5
  },

  scoreCircle:{
    width:62,
    height:62,
    borderRadius:31,
    borderWidth:2,
    borderColor:"#DCE9FF",
    alignItems:"center",
    justifyContent:"center"
  },

  scoreValue:{
    color:"#fff",
    fontSize:20,
    fontWeight:"900"
  },

  scoreLabel:{
    color:"#DCE9FF",
    fontSize:6,
    fontWeight:"900",
    letterSpacing:.7
  },

  heroDivider:{
    height:1,
    backgroundColor:"rgba(255,255,255,.16)",
    marginVertical:16
  },

  heroStats:{
    flexDirection:"row"
  },

  heroStat:{
    flex:1
  },

  heroStatLabel:{
    color:"#DCE9FF",
    fontSize:8,
    fontWeight:"900",
    letterSpacing:1
  },

  heroStatValue:{
    color:"#fff",
    fontSize:14,
    fontWeight:"800",
    marginTop:4
  },

  grid:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:9,
    marginBottom:4
  },

  metricCard:{
    width:"48.5%",
    backgroundColor:"#fff",
    borderRadius:17,
    padding:14
  },

  metricIcon:{
    width:33,
    height:33,
    borderRadius:10,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginBottom:9
  },

  metricLabel:{
    fontSize:9,
    fontWeight:"800",
    color:colors.secondary
  },

  metricValue:{
    fontSize:17,
    fontWeight:"900",
    marginTop:4
  },

  sectionHeader:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginTop:21,
    marginBottom:9
  },

  sectionTitle:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text
  },

  sectionAction:{
    fontSize:11,
    fontWeight:"800",
    color:colors.primary
  },

  snapshotCard:{
    backgroundColor:"#fff",
    borderRadius:18,
    paddingHorizontal:15
  },

  snapshotRow:{
    minHeight:57,
    flexDirection:"row",
    alignItems:"center"
  },

  snapshotBorder:{
    borderBottomWidth:1,
    borderBottomColor:colors.border
  },

  snapshotIcon:{
    width:34,
    height:34,
    borderRadius:10,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  snapshotLabel:{
    flex:1,
    fontSize:12,
    fontWeight:"700",
    color:colors.secondary
  },

  snapshotValue:{
    fontSize:13,
    fontWeight:"900",
    color:colors.text
  },

  featureCard:{
    backgroundColor:"#fff",
    borderRadius:18,
    padding:15
  },

  featureTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  featureIcon:{
    width:43,
    height:43,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  goalIcon:{
    width:43,
    height:43,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  investIcon:{
    width:43,
    height:43,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  featureTitle:{
    fontSize:14,
    fontWeight:"900",
    color:colors.text
  },

  featureSub:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  progressTrack:{
    height:8,
    borderRadius:4,
    backgroundColor:colors.background,
    overflow:"hidden",
    marginTop:13
  },

  progressFill:{
    height:"100%",
    borderRadius:4,
    backgroundColor:colors.primary
  },

  featureBottom:{
    flexDirection:"row",
    justifyContent:"space-between",
    marginTop:8
  },

  smallStatus:{
    fontSize:10,
    fontWeight:"700",
    color:colors.secondary
  },

  goalPct:{
    fontSize:14,
    fontWeight:"900",
    color:colors.primary
  },

  listCard:{
    backgroundColor:"#fff",
    borderRadius:16,
    padding:13,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:7
  },

  listIcon:{
    width:39,
    height:39,
    borderRadius:12,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  listTitle:{
    fontSize:12,
    fontWeight:"900",
    color:colors.text
  },

  listSub:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  listAmount:{
    fontSize:12,
    fontWeight:"900"
  },

  insightCard:{
    backgroundColor:"#fff",
    borderRadius:17,
    borderLeftWidth:4,
    padding:15,
    flexDirection:"row",
    gap:11
  },

  insightTitle:{
    fontSize:13,
    fontWeight:"900",
    color:colors.text
  },

  insightText:{
    fontSize:11,
    lineHeight:16,
    color:colors.secondary,
    marginTop:3
  },

  insightAmount:{
    fontSize:13,
    fontWeight:"900",
    color:colors.primary,
    marginTop:6
  },

  emptyCard:{
    backgroundColor:"#fff",
    borderRadius:17,
    minHeight:57,
    paddingHorizontal:15,
    flexDirection:"row",
    alignItems:"center"
  },

  emptyText:{
    flex:1,
    fontSize:12,
    fontWeight:"700",
    color:colors.secondary,
    marginHorizontal:11
  },

  quickSection:{
    marginTop:23
  },

  quickTitle:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text,
    marginBottom:9
  },

  quickGrid:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:8
  },

  quickAction:{
    width:"48.7%",
    minHeight:54,
    backgroundColor:"#fff",
    borderRadius:15,
    paddingHorizontal:13,
    flexDirection:"row",
    alignItems:"center",
    gap:9
  },

  quickActionText:{
    fontSize:11,
    fontWeight:"800",
    color:colors.text
  }

});
