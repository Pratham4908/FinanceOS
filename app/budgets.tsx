import {useMemo,useState} from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View, RefreshControl} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import * as Crypto from "expo-crypto";
import {colors, useTheme, ThemeColors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {budgetStatus} from "@/lib/budget";
import {useFinanceStore,Budget} from "@/lib/store";

const categories=[
  "Food",
  "Shopping",
  "Transport",
  "Bills",
  "Education",
  "Entertainment",
  "Healthcare",
  "Rent",
  "Subscriptions",
  "Travel",
  "Other"
];

export default function Budgets(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);

  const {
    budgets,
    transactions,
    addBudget,
    updateBudget,
    deleteBudget,
    refreshTransactions
  }=useFinanceStore();

  const insets = useSafeAreaInsets();
  const [show,setShow]=useState(false);
  const [editing,setEditing]=useState<Budget|null>(null);
  const [category,setCategory]=useState("Food");
  const [limit,setLimit]=useState("");
  const [rollover,setRollover]=useState(false);
  const [busy,setBusy]=useState(false);

  const totalLimit=useMemo(
    ()=>budgets.reduce(
      (sum,b)=>sum+b.monthlyLimit,
      0
    ),
    [budgets]
  );

  const totalSpent=useMemo(
    ()=>budgets.reduce(
      (sum,b)=>sum+budgetStatus(
        b,
        transactions
      ).spent,
      0
    ),
    [budgets,transactions]
  );

  const totalRemaining=
    totalLimit-totalSpent;

  const openCreate=()=>{

    setEditing(null);
    setCategory(
      categories.find(
        c=>!budgets.some(
          b=>b.category===c
        )
      )||"Food"
    );
    setLimit("");
    setRollover(false);
    setShow(true);
  };

  const openEdit=(budget:Budget)=>{

    setEditing(budget);
    setCategory(budget.category);
    setLimit(
      String(budget.monthlyLimit)
    );
    setRollover(
      budget.rollover
    );
    setShow(true);
  };

  const closeForm=()=>{
    setShow(false);
    setEditing(null);
    setLimit("");
    setRollover(false);
  };

  const save=()=>{

    const n=Number(limit);

    if(!Number.isFinite(n)||n<=0){
      Alert.alert(
        "Invalid limit",
        "Enter a monthly limit greater than ₹0."
      );
      return;
    }

    const duplicate=budgets.some(
      b=>
        b.category===category &&
        b.id!==editing?.id
    );

    if(duplicate){
      Alert.alert(
        "Budget already exists",
        `You already have a budget for ${category}.`
      );
      return;
    }

    if(editing){

      updateBudget(
        editing.id,
        {
          category,
          monthlyLimit:n,
          rollover
        }
      );

    }else{

      addBudget({
        id:Crypto.randomUUID(),
        category,
        monthlyLimit:n,
        rollover
      });

    }

    closeForm();
  };

  const confirmDelete=(budget:Budget)=>{

    Alert.alert(
      "Delete budget?",
      `${budget.category} · ${formatINR(
        budget.monthlyLimit
      )} monthly`,
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Delete",
          style:"destructive",
          onPress:()=>{
            deleteBudget(
              budget.id
            );
          }
        }
      ]
    );
  };

  const refresh=async()=>{

    try{
      setBusy(true);

      await refreshTransactions();

    }catch{
      Alert.alert(
        "Refresh failed",
        "Could not refresh financial data."
      );
    }finally{
      setBusy(false);
    }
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
      
      refreshControl={
        <RefreshControl
          refreshing={busy}
          onRefresh={refresh}
        />
      }>

        <View style={s.head}>
          <Pressable
            style={s.backBtn}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)/home");
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={{flex:1, marginLeft: 12}}>

            <Text style={s.title}>
              Budgets
            </Text>

            <Text style={s.sub}>
              Control spending before it controls you.
            </Text>

          </View>

          


          <Pressable
            style={s.add}
            onPress={openCreate}
          >
            <Ionicons
              name="add"
              size={24}
              color="#fff"
            />
          </Pressable>

        </View>

        <View style={s.summary}>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              MONTHLY LIMIT
            </Text>

            <Text style={s.summaryValue}>
              {formatINR(totalLimit)}
            </Text>
          </View>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              SPENT
            </Text>

            <Text
              style={[
                s.summaryValue,
                {
                  color:
                    totalSpent>totalLimit
                      ? colors.red
                      : colors.text
                }
              ]}
            >
              {formatINR(totalSpent)}
            </Text>
          </View>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              REMAINING
            </Text>

            <Text
              style={[
                s.summaryValue,
                {
                  color:
                    totalRemaining<0
                      ? colors.red
                      : colors.green
                }
              ]}
            >
              {formatINR(
                Math.abs(totalRemaining)
              )}
            </Text>

            {totalRemaining<0&&(
              <Text style={s.overText}>
                                Over budget
              </Text>
            )}

          </View>

        </View>

        {/* Month-End Savings Sweep Banner */}
        <Pressable
          style={s.savingsBanner}
          onPress={() => router.push("/savings" as any)}
          accessibilityRole="button"
          accessibilityLabel="Open Savings Vault"
        >
          <View style={s.savingsBannerIcon}>
            <Ionicons name="shield-checkmark" size={22} color={colors.green} />
          </View>
          <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={s.savingsBannerTitle}>Automated Savings Sweep</Text>
              <View style={s.savingsLiveBadge}>
                <Text style={s.savingsLiveBadgeText}>MONTH-END</Text>
              </View>
            </View>
            <Text style={s.savingsBannerSub}>
              {totalRemaining > 0
                ? `${formatINR(totalRemaining)} surplus will transfer to Savings Vault on month-end`
                : "Automatic month-end rollover into sovereign Savings Vault"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>

        {budgets.map(b=>{

          const x=
            budgetStatus(
              b,
              transactions
            );

          return(
            <Pressable
              key={b.id}
              style={s.card}
              onPress={()=>
                openEdit(b)
              }
              onLongPress={()=>
                confirmDelete(b)
              }
            >

              <View style={s.cardTop}>

                <View style={s.categoryIcon}>

                  <Ionicons
                    name={
                      b.category==="Food"
                        ? "restaurant-outline"
                        : b.category==="Transport"
                        ? "car-outline"
                        : b.category==="Shopping"
                        ? "cart-outline"
                        : "wallet-outline"
                    }
                    size={20}
                    color={
                      x.over
                        ? colors.red
                        : colors.primary
                    }
                  />

                </View>

                <View style={{flex:1}}>

                  <Text style={s.name}>
                    {b.category}
                  </Text>

                  <Text style={s.limitText}>
                    {formatINR(
                      b.monthlyLimit
                    )} monthly
                  </Text>

                </View>

                <Text
                  style={[
                    s.pct,
                    {
                      color:
                        x.over
                          ? colors.red
                          : colors.primary
                    }
                  ]}
                >
                  {Math.round(x.percent)}%
                </Text>

              </View>

              <View style={s.track}>

                <View
                  style={[
                    s.progress,
                    {
                      width:`${x.percent}%`,
                      backgroundColor:
                        x.over
                          ? colors.red
                          : colors.primary
                    }
                  ]}
                />

              </View>

              <View style={s.row}>

                <View>

                  <Text style={s.metaLabel}>
                    SPENT
                  </Text>

                  <Text style={s.metaValue}>
                    {formatINR(x.spent)}
                  </Text>

                </View>

                <View style={s.rightMeta}>

                  <Text style={s.metaLabel}>
                    {x.over
                      ? "OVER"
                      : "REMAINING"}
                  </Text>

                  <Text
                    style={[
                      s.metaValue,
                      {
                        color:
                          x.over
                            ? colors.red
                            : colors.text
                      }
                    ]}
                  >
                    {formatINR(
                      Math.abs(x.remaining)
                    )}
                  </Text>

                </View>

              </View>

              <View style={s.budgetInsightRow}>

                <View style={s.insightBadge}>
                  <Ionicons
                    name={
                      x.forecast==="over"
                        ? "trending-up-outline"
                        : x.forecast==="watch"
                          ? "speedometer-outline"
                          : "checkmark-circle-outline"
                    }
                    size={14}
                    color={
                      x.forecast==="over"
                        ? colors.red
                        : x.forecast==="watch"
                          ? "#A56A00"
                          : colors.primary
                    }
                  />

                  <Text
                    style={[
                      s.insightBadgeText,
                      {
                        color:
                          x.forecast==="over"
                            ? colors.red
                            : x.forecast==="watch"
                              ? "#A56A00"
                              : colors.primary
                      }
                    ]}
                  >
                    {x.forecast==="over"
                      ? "Forecast: Over"
                      : x.forecast==="watch"
                        ? "Forecast: Watch"
                        : "Forecast: Safe"}
                  </Text>
                </View>

                <Text style={s.paceText}>
                  {Math.round(x.pacePercent)}% of expected pace
                </Text>

              </View>

              <View style={s.forecastBox}>

                <View style={s.forecastItem}>
                  <Text style={s.forecastLabel}>
                    PROJECTED
                  </Text>
                  <Text
                    style={[
                      s.forecastValue,
                      {
                        color:
                          x.forecast==="over"
                            ? colors.red
                            : colors.text
                      }
                    ]}
                  >
                    {formatINR(x.projectedSpend)}
                  </Text>
                </View>

                <View style={s.forecastDivider}/>

                <View style={s.forecastItem}>
                  <Text style={s.forecastLabel}>
                    {x.projectedRemaining>=0
                      ? "FORECAST LEFT"
                      : "FORECAST OVER"}
                  </Text>

                  <Text
                    style={[
                      s.forecastValue,
                      {
                        color:
                          x.projectedRemaining<0
                            ? colors.red
                            : colors.primary
                      }
                    ]}
                  >
                    {formatINR(
                      Math.abs(x.projectedRemaining)
                    )}
                  </Text>
                </View>

                <View style={s.forecastDays}>
                  <Ionicons
                    name="calendar-outline"
                    size={13}
                    color={colors.secondary}
                  />
                  <Text style={s.forecastDaysText}>
                    {x.daysRemaining} days left
                  </Text>
                </View>

              </View>

              <View style={s.cardFooter}>

                <View style={s.footerItem}>

                  <Ionicons
                    name={
                      x.over
                        ? "warning-outline"
                        : "checkmark-circle-outline"
                    }
                    size={15}
                    color={
                      x.over
                        ? colors.red
                        : colors.green
                    }
                  />

                  <Text
                    style={[
                      s.footerText,
                      {
                        color:
                          x.over
                            ? colors.red
                            : colors.secondary
                      }
                    ]}
                  >
                    {x.over
                      ? "Budget exceeded"
                      : "Within budget"}
                  </Text>

                </View>

                {b.rollover&&(
                  <View style={s.footerItem}>

                    <Ionicons
                      name="repeat-outline"
                      size={15}
                      color={colors.secondary}
                    />

                    <Text style={s.footerText}>
                      Rollover
                    </Text>

                  </View>
                )}

                <View style={s.footerActions}>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${b.category} budget`}
                    hitSlop={10}
                    onPress={() => confirmDelete(b)}
                    style={s.deleteButton}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.red}
                    />
                  </Pressable>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={colors.muted}
                  />

                </View>

              </View>

            </Pressable>
          );

        })}

        {!budgets.length&&(

          <View style={s.empty}>

            <View style={s.emptyIcon}>

              <Ionicons
                name="pie-chart-outline"
                size={38}
                color={colors.primary}
              />

            </View>

            <Text style={s.emptyTitle}>
              No budgets yet
            </Text>

            <Text style={s.emptyText}>
              Create your first monthly spending
              budget to start tracking your money.
            </Text>

            <Pressable
              style={s.emptyButton}
              onPress={openCreate}
            >
              <Text style={s.emptyButtonText}>
                Create budget
              </Text>
            </Pressable>

          </View>

        )}

      </ScrollView>

      <Pressable
        style={s.fab}
        onPress={openCreate}
      >
        <Ionicons
          name="add"
          size={30}
          color="#fff"
        />
      </Pressable>

      {show&&(

        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>

                <Text style={s.sheetTitle}>
                  {editing
                    ? "Edit budget"
                    : "New budget"}
                </Text>

                <Text style={s.sheetSub}>
                  Set a monthly spending limit.
                </Text>

              </View>

              <Pressable
                onPress={closeForm}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <Text style={s.label}>
              CATEGORY
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >

              {categories.map(c=>{

                const used=
                  budgets.some(
                    b=>
                      b.category===c &&
                      b.id!==editing?.id
                  );

                return(
                  <Pressable
                    key={c}
                    disabled={used}
                    onPress={()=>
                      setCategory(c)
                    }
                    style={[
                      s.chip,
                      category===c&&
                        s.chipActive,
                      used&&
                        s.chipDisabled
                    ]}
                  >

                    <Text
                      style={[
                        s.chipText,
                        category===c&&
                          s.chipTextActive,
                        used&&
                          s.chipTextDisabled
                      ]}
                    >
                      {c}
                    </Text>

                  </Pressable>
                );

              })}

            </ScrollView>

            <Text style={s.label}>
              MONTHLY LIMIT
            </Text>

            <TextInput
              value={limit}
              onChangeText={setLimit}
              keyboardType="decimal-pad"
              placeholder="Monthly limit ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <View style={s.switchRow}>

              <View style={{flex:1}}>

                <Text style={s.switchTitle}>
                  Rollover
                </Text>

                <Text style={s.switchSub}>
                  Carry unused budget into the next month.
                </Text>

              </View>

              <Switch
                value={rollover}
                onValueChange={setRollover}
                trackColor={{
                  false:colors.border,
                  true:colors.lightBlue
                }}
                thumbColor={
                  rollover
                    ? colors.primary
                    : "#fff"
                }
              />

            </View>

            <Pressable
              style={s.save}
              onPress={save}
            >
              <Text style={s.saveText}>
                {editing
                  ? "Save changes"
                  : "Create budget"}
              </Text>
            </Pressable>

          </View>

        </View>

      )}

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
    justifyContent:"space-between",
    alignItems:"center"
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

  iconButton:{
    width:44,
    height:44,
    borderRadius:15,
    backgroundColor:colors.card,
    alignItems:"center",
    justifyContent:"center",
    marginRight:8
  },

  add:{
    width:46,
    height:46,
    borderRadius:16,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center"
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

  summary:{
    flexDirection:"row",
    gap:8,
    marginBottom:14
  },

  summaryCard:{
    flex:1,
    backgroundColor:colors.card,
    borderRadius:15,
    padding:12
  },

  summaryLabel:{
    fontSize:9,
    fontWeight:"800",
    color:colors.secondary,
    letterSpacing:.4
  },

  summaryValue:{
    fontSize:15,
    fontWeight:"900",
    color:colors.text,
    marginTop:5
  },

  overText:{
    fontSize:9,
    fontWeight:"800",
    color:colors.red,
    marginTop:3
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:17,
    marginBottom:10
  },

  cardTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  categoryIcon:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontWeight:"900",
    color:colors.text,
    fontSize:15
  },

  limitText:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  pct:{
    fontWeight:"900",
    fontSize:15
  },

  track:{
    height:9,
    backgroundColor:colors.lightBlue,
    borderRadius:9,
    marginVertical:14,
    overflow:"hidden"
  },

  progress:{
    height:"100%",
    borderRadius:9
  },

  row:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  metaLabel:{
    fontSize:9,
    fontWeight:"800",
    color:colors.secondary,
    letterSpacing:.4
  },

  metaValue:{
    fontSize:14,
    fontWeight:"900",
    color:colors.text,
    marginTop:3
  },

  rightMeta:{
    alignItems:"flex-end"
  },

  budgetInsightRow:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:9
  },

  insightBadge:{
    flexDirection:"row",
    alignItems:"center",
    paddingHorizontal:9,
    paddingVertical:5,
    borderRadius:9,
    backgroundColor:colors.lightBlue
  },

  insightBadgeText:{
    fontSize:9,
    fontWeight:"900",
    marginLeft:5
  },

  paceText:{
    fontSize:9,
    fontWeight:"700",
    color:colors.secondary
  },

  forecastBox:{
    flexDirection:"row",
    alignItems:"center",
    backgroundColor:colors.background,
    borderRadius:12,
    padding:10,
    marginBottom:10
  },

  forecastItem:{
    flex:1
  },

  forecastLabel:{
    fontSize:8,
    fontWeight:"900",
    letterSpacing:.4,
    color:colors.secondary
  },

  forecastValue:{
    fontSize:13,
    fontWeight:"900",
    marginTop:3
  },

  forecastDivider:{
    width:1,
    height:30,
    backgroundColor:colors.border,
    marginHorizontal:10
  },

  forecastDays:{
    flexDirection:"row",
    alignItems:"center",
    marginLeft:8
  },

  forecastDaysText:{
    fontSize:9,
    color:colors.secondary,
    marginLeft:4
  },

  footerActions:{
    flexDirection:"row",
    alignItems:"center",
    gap:8
  },

  deleteButton:{
    width:36,
    height:36,
    borderRadius:10,
    alignItems:"center",
    justifyContent:"center",
    backgroundColor:colors.lightRed
  },

  cardFooter:{
    borderTopWidth:1,
    borderTopColor:colors.border,
    marginTop:14,
    paddingTop:11,
    flexDirection:"row",
    alignItems:"center"
  },

  footerItem:{
    flexDirection:"row",
    alignItems:"center",
    marginRight:14
  },

  footerText:{
    fontSize:10,
    fontWeight:"700",
    color:colors.secondary,
    marginLeft:4
  },

  empty:{
    alignItems:"center",
    paddingHorizontal:25,
    paddingVertical:55
  },

  emptyIcon:{
    width:76,
    height:76,
    borderRadius:24,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginBottom:15
  },

  emptyTitle:{
    fontSize:20,
    fontWeight:"900",
    color:colors.text
  },

  emptyText:{
    fontSize:12,
    color:colors.secondary,
    textAlign:"center",
    lineHeight:18,
    marginTop:7
  },

  emptyButton:{
    backgroundColor:colors.primary,
    paddingHorizontal:20,
    height:45,
    borderRadius:13,
    alignItems:"center",
    justifyContent:"center",
    marginTop:18
  },

  emptyButtonText:{
    color:"#fff",
    fontWeight:"900"
  },

  fab:{
    position:"absolute",
    right:20,
    bottom:25,
    width:58,
    height:58,
    borderRadius:29,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    elevation:6
  },

  overlay:{
    position:"absolute",
    left:0,
    right:0,
    top:0,
    bottom:0,
    backgroundColor:"rgba(23,32,51,.28)",
    justifyContent:"flex-end"
  },

  sheet:{
    backgroundColor:"#fff",
    borderTopLeftRadius:26,
    borderTopRightRadius:26,
    padding:20,
    paddingBottom:35
  },

  sheetHead:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  sheetTitle:{
    fontSize:22,
    fontWeight:"900",
    color:colors.text
  },

  sheetSub:{
    fontSize:12,
    color:colors.secondary,
    marginTop:3
  },

  label:{
    fontSize:10,
    fontWeight:"900",
    color:colors.secondary,
    letterSpacing:.7,
    marginTop:18,
    marginBottom:5
  },

  chip:{
    paddingHorizontal:14,
    paddingVertical:10,
    borderRadius:20,
    backgroundColor:colors.background,
    marginRight:7,
    marginBottom:4
  },

  chipActive:{
    backgroundColor:colors.lightBlue
  },

  chipDisabled:{
    opacity:.35
  },

  chipText:{
    fontSize:12,
    color:colors.secondary
  },

  chipTextActive:{
    color:colors.primary,
    fontWeight:"900"
  },

  chipTextDisabled:{
    color:colors.muted
  },

  input:{
    height:52,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    paddingHorizontal:15,
    fontSize:15,
    color:colors.text
  },

  switchRow:{
    flexDirection:"row",
    alignItems:"center",
    marginTop:18,
    paddingVertical:5
  },

  switchTitle:{
    fontSize:14,
    fontWeight:"900",
    color:colors.text
  },

  switchSub:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3,
    paddingRight:15
  },

  save:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:18
  },

    saveText:{
    color:"#fff",
    fontWeight:"900"
  },

  savingsBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cardElevated,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  savingsBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  savingsBannerTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  savingsLiveBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savingsLiveBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.green,
    letterSpacing: 0.3,
  },
  savingsBannerSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  }

});
