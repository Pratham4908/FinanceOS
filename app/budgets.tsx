import {useMemo,useState} from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View, RefreshControl} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useTheme, ThemeColors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {budgetStatus} from "@/lib/budget";
import {useFinanceStore,Budget} from "@/lib/store";
import {createId} from "@/lib/id";
import {showAlert,confirmAction} from "@/lib/dialog";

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
    savingsSweeps,
    hideBalances,
    addBudget,
    updateBudget,
    deleteBudget,
    refreshTransactions
  }=useFinanceStore();
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const insets = useSafeAreaInsets();
  const [show,setShow]=useState(false);
  const [editing,setEditing]=useState<Budget|null>(null);
  const [category,setCategory]=useState("Food");
  const [limit,setLimit]=useState("");
  const [_rollover,setRollover]=useState(false);
  const [unusedAction,setUnusedAction]=useState<"carry_over"|"transfer_to_savings">("transfer_to_savings");
  const [busy,setBusy]=useState(false);

  const statuses = useMemo(
    () => budgets.map((b) => ({
      budget: b,
      status: budgetStatus(b, transactions, new Date(), savingsSweeps),
    })),
    [budgets, transactions, savingsSweeps]
  );

  const totalLimit=useMemo(
    ()=>statuses.reduce(
      (sum,item)=>sum+(item.status.effectiveLimit ?? item.budget.monthlyLimit),
      0
    ),
    [statuses]
  );

  const totalCarryOverAdded=useMemo(
    ()=>statuses.reduce(
      (sum,item)=>sum+(item.status.carryOverAmount || 0),
      0
    ),
    [statuses]
  );

  const totalSpent=useMemo(
    ()=>statuses.reduce(
      (sum,item)=>sum+item.status.spent,
      0
    ),
    [statuses]
  );

  const totalRemaining=
    totalLimit-totalSpent;

  const totalSavingsSlated=useMemo(
    ()=>statuses.reduce((sum,{budget,status})=>{
      const carriesForward=budget.unusedAction==="carry_over"||(budget.rollover&&budget.unusedAction!=="transfer_to_savings");
      if(carriesForward)return sum;
      return sum+Math.max(0,budget.monthlyLimit-status.spent);
    },0),
    [statuses]
  );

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
    setUnusedAction("transfer_to_savings");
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
    setUnusedAction(
      budget.unusedAction || (budget.rollover ? "carry_over" : "transfer_to_savings")
    );
    setShow(true);
  };

  const closeForm=()=>{
    setShow(false);
    setEditing(null);
    setLimit("");
    setRollover(false);
    setUnusedAction("transfer_to_savings");
  };

  const save=()=>{

    const n=Number(limit);

    if(!Number.isFinite(n)||n<=0){
      showAlert(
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
      showAlert(
        "Budget already exists",
        `You already have a budget for ${category}.`
      );
      return;
    }

    const isCarry = unusedAction === "carry_over";

    if(editing){

      updateBudget(
        editing.id,
        {
          category,
          monthlyLimit:n,
          rollover:isCarry,
          unusedAction
        }
      );

    }else{

      addBudget({
        id:createId(),
        category,
        monthlyLimit:n,
        rollover:isCarry,
        unusedAction
      });

    }

    closeForm();
  };

  const confirmDelete=(budget:Budget)=>{

    void confirmAction({
      title:"Delete budget?",
      message:`${budget.category} · ${hideBalances?"••••••":formatINR(budget.monthlyLimit)} monthly`,
      confirmLabel:"Delete",
      destructive:true,
    }).then((confirmed)=>{
      if(!confirmed)return;
      deleteBudget(budget.id);
    });
  };

  const refresh=async()=>{

    try{
      setBusy(true);

      await refreshTransactions();

    }catch{
      showAlert(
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

          


          {budgets.length > 0 && (
            <Pressable
              style={s.add}
              onPress={openCreate}
              accessibilityRole="button"
              accessibilityLabel="Create a budget"
            >
              <Ionicons
                name="add"
                size={24}
                color={colors.onPrimary}
              />
            </Pressable>
          )}

        </View>

        <View style={s.summary}>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              {totalCarryOverAdded > 0 ? "TOTAL LIMIT" : "LIMIT"}
            </Text>

            <Text style={s.summaryValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
              {mask(totalLimit)}
            </Text>
            {totalCarryOverAdded > 0 && (
              <Text style={s.carryNote} numberOfLines={1}>
                +{mask(totalCarryOverAdded)} rolled over
              </Text>
            )}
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
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}
            >
              {mask(totalSpent)}
            </Text>
          </View>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              LEFT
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
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}
            >
              {mask(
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

        {/* Savings Vault shortcut */}
        <Pressable
          style={s.savingsBanner}
          onPress={() => router.push("/savings" as any)}
          accessibilityRole="button"
          accessibilityLabel="Open Savings Vault"
          accessibilityHint="Review your savings and make a transfer."
        >
          <View style={s.savingsBannerIcon}>
            <Ionicons name="shield-checkmark" size={22} color={colors.green} />
          </View>
          <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
            <Text style={s.savingsBannerTitle} numberOfLines={1}>
              Savings Vault{totalSavingsSlated > 0 ? ` · ${mask(totalSavingsSlated)} ready` : ""}
            </Text>
            <Text style={s.savingsBannerSub} numberOfLines={2}>
              {totalSavingsSlated > 0
                ? `${mask(totalSavingsSlated)} from rollover budgets is slated for Savings at month-end.`
                : "Review your savings and month-end budget transfers."}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>

        {budgets.map(b=>{

          const x=
            statuses.find((item) => item.budget.id === b.id)?.status ??
            budgetStatus(
              b,
              transactions,
              new Date(),
              savingsSweeps
            );

          return(
            <Pressable
              key={b.id}
              style={s.card}
              accessibilityRole="button"
              accessibilityLabel={`${b.category} budget, ${formatINR(b.monthlyLimit)} monthly limit. Tap to edit.`}
              accessibilityHint="Long press to delete this budget."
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
                      x.effectiveLimit ?? b.monthlyLimit
                    )} monthly{x.carryOverAmount ? ` (base ${formatINR(b.monthlyLimit)})` : ""}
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

                <View style={s.footerItem}>
                  <Ionicons
                    name={b.unusedAction === "carry_over" || (b.rollover && b.unusedAction !== "transfer_to_savings") ? "repeat-outline" : "shield-checkmark-outline"}
                    size={14}
                    color={b.unusedAction === "carry_over" || (b.rollover && b.unusedAction !== "transfer_to_savings") ? colors.primary : colors.green}
                  />
                  <Text
                    style={[
                      s.footerText,
                      { color: b.unusedAction === "carry_over" || (b.rollover && b.unusedAction !== "transfer_to_savings") ? colors.primary : colors.green }
                    ]}
                  >
                    {b.unusedAction === "carry_over" || (b.rollover && b.unusedAction !== "transfer_to_savings")
                      ? "Carry to Next Month"
                      : "Transfers to Savings"}
                  </Text>
                </View>

                {Boolean(x.carryOverAmount && x.carryOverAmount > 0) && (
                  <View style={[s.footerItem, { backgroundColor: "rgba(56, 189, 248, 0.12)", paddingHorizontal: 6, borderRadius: 6 }]}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primary }}>
                      +{formatINR(x.carryOverAmount || 0)} rolled over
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
              accessibilityRole="button"
              accessibilityLabel="Create budget"
            >
              <Text style={s.emptyButtonText}>
                Create budget
              </Text>
            </Pressable>

          </View>

        )}

      </ScrollView>

      <Modal
        visible={show}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeForm}
      >

        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeForm} accessibilityLabel="Close budget form overlay" />

          <View style={[s.sheet, { maxHeight: "88%", paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>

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
                accessibilityRole="button"
                accessibilityLabel="Close budget form"
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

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

            <Text style={[s.label, { marginTop: 14 }]}>
              WHAT TO DO WITH UNUSED BUDGET AT MONTH-END?
            </Text>

            <View style={s.unusedOptionsWrap}>
              <Pressable
                style={[
                  s.unusedOptionCard,
                  unusedAction === "carry_over" && s.unusedOptionCardActive,
                ]}
                onPress={() => {
                  setUnusedAction("carry_over");
                  setRollover(true);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: unusedAction === "carry_over" }}
                accessibilityLabel="Carry over unused budget to next month"
              >
                <View style={s.unusedOptionTop}>
                  <Ionicons
                    name={unusedAction === "carry_over" ? "repeat" : "repeat-outline"}
                    size={20}
                    color={unusedAction === "carry_over" ? colors.primary : colors.secondary}
                  />
                  <Text
                    style={[
                      s.unusedOptionTitle,
                      unusedAction === "carry_over" && { color: colors.primary, fontWeight: "800" },
                    ]}
                  >
                    Option A: Carry Over to Next Month
                  </Text>
                  <Ionicons
                    name={unusedAction === "carry_over" ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={unusedAction === "carry_over" ? colors.primary : colors.muted}
                  />
                </View>
                <Text style={s.unusedOptionDesc}>
                  Any unspent budget limit is rolled over to increase this category's limit next month.
                </Text>
              </Pressable>

              <Pressable
                style={[
                  s.unusedOptionCard,
                  unusedAction === "transfer_to_savings" && s.unusedOptionCardActiveGreen,
                ]}
                onPress={() => {
                  setUnusedAction("transfer_to_savings");
                  setRollover(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: unusedAction === "transfer_to_savings" }}
                accessibilityLabel="Use eligible unused budget for a month-end Savings transfer"
              >
                <View style={s.unusedOptionTop}>
                  <Ionicons
                    name={unusedAction === "transfer_to_savings" ? "shield-checkmark" : "shield-checkmark-outline"}
                    size={20}
                    color={unusedAction === "transfer_to_savings" ? colors.green : colors.secondary}
                  />
                  <Text
                    style={[
                      s.unusedOptionTitle,
                      unusedAction === "transfer_to_savings" && { color: colors.green, fontWeight: "800" },
                    ]}
                  >
                    Option B: Transfer to Savings Vault
                  </Text>
                  <Ionicons
                    name={unusedAction === "transfer_to_savings" ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={unusedAction === "transfer_to_savings" ? colors.green : colors.muted}
                  />
                </View>
                <Text style={s.unusedOptionDesc}>
                  FinanceOS attempts an internal Savings transfer after month-end. Android may delay it; carry-forward amounts stay in the budget, and this does not move money at your bank.
                </Text>
              </Pressable>
            </View>

            <Pressable
              style={s.save}
              onPress={save}
              accessibilityRole="button"
              accessibilityLabel={editing ? "Save budget changes" : "Create budget"}
            >
              <Text style={s.saveText}>
                {editing
                  ? "Save changes"
                  : "Create budget"}
              </Text>
            </Pressable>

            </ScrollView>

          </View>

        </KeyboardAvoidingView>

      </Modal>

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
    paddingBottom:120,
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
    fontSize:8,
    fontWeight:"800",
    color:colors.secondary,
    letterSpacing:0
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

  carryNote:{
    fontSize:9,
    fontWeight:"700",
    color:colors.primary,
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
    color:colors.onPrimary,
    fontWeight:"900"
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(23,32,51,.36)",
    justifyContent:"flex-end"
  },

  sheet:{
    backgroundColor:colors.card,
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
    color:colors.onPrimary,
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
  savingsBannerSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  unusedOptionsWrap: {
    gap: 10,
    marginTop: 8,
    marginBottom: 6,
  },
  unusedOptionCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  unusedOptionCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.lightBlue,
  },
  unusedOptionCardActiveGreen: {
    borderColor: colors.green,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
  },
  unusedOptionTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  unusedOptionTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  unusedOptionDesc: {
    fontSize: 11,
    color: colors.secondary,
    lineHeight: 16,
    paddingLeft: 28,
  },

});
