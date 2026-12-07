import {useMemo,useState} from "react";
import {
  Alert,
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
import {colors, useTheme, ThemeColors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {useFinanceStore} from "@/lib/store";
import {Goal} from "@/lib/types";
import {getGoalInsight} from "@/lib/goalInsights";
import * as Haptics from "expo-haptics";

export default function Goals(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);

  const {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    refreshGoals
  }=useFinanceStore();

  const insets = useSafeAreaInsets();
  const [showForm,setShowForm]=useState(false);
  const [editing,setEditing]=useState<Goal|null>(null);
  const [name,setName]=useState("");
  const [target,setTarget]=useState("");
  const [current,setCurrent]=useState("");
  const [deadline,setDeadline]=useState("");
  const [busy,setBusy]=useState(false);

  const [amountModal,setAmountModal]=useState(false);
  const [amountMode,setAmountMode]=useState<"add"|"remove">("add");
  const [amountGoal,setAmountGoal]=useState<Goal|null>(null);
  const [amountValue,setAmountValue]=useState("");
  const [celebrationGoal, setCelebrationGoal] = useState<{
    goalName: string;
    milestone: number;
    target: number;
  } | null>(null);

  const totalTarget=useMemo(
    ()=>goals.reduce((sum,g)=>sum+g.target,0),
    [goals]
  );

  const totalCurrent=useMemo(
    ()=>goals.reduce((sum,g)=>sum+g.current,0),
    [goals]
  );

  const openCreate=()=>{
    setEditing(null);
    setName("");
    setTarget("");
    setCurrent("");
    setDeadline("");
    setShowForm(true);
  };

  const openEdit=(goal:Goal)=>{
    setEditing(goal);
    setName(goal.name);
    setTarget(String(goal.target));
    setCurrent(String(goal.current));
    setDeadline(goal.deadline||"");
    setShowForm(true);
  };

  const closeForm=()=>{
    setShowForm(false);
    setEditing(null);
  };

  const save=()=>{

    const cleanName=name.trim();
    const t=Number(target);
    const c=Number(current)||0;

    if(!cleanName){
      Alert.alert("Goal name required","Enter a name for this goal.");
      return;
    }

    if(!Number.isFinite(t)||t<=0){
      Alert.alert("Invalid target","Enter a target amount greater than ₹0.");
      return;
    }

    if(!Number.isFinite(c)||c<0){
      Alert.alert("Invalid amount","Saved amount cannot be negative.");
      return;
    }

    if(c>t){
      Alert.alert(
        "Amount is too high",
        "Already saved cannot be greater than the target."
      );
      return;
    }

    const value={
      name:cleanName,
      target:t,
      current:c,
      deadline:deadline.trim()||undefined
    };

    if(editing){
      updateGoal(editing.id,value);
    }else{
      addGoal({
        id:`g_${Date.now()}`,
        ...value
      });
    }

    closeForm();
  };

  const changeAmount=(goal:Goal,delta:number)=>{

    const next=Math.max(
      0,
      Math.min(goal.target,goal.current+delta)
    );

    updateGoal(goal.id,{
      current:next
    });
  };

  const openAmountModal=(
    goal:Goal,
    mode:"add"|"remove"
  )=>{
    setAmountGoal(goal);
    setAmountMode(mode);
    setAmountValue("");
    setAmountModal(true);
  };

  const closeAmountModal=()=>{
    setAmountModal(false);
    setAmountGoal(null);
    setAmountValue("");
  };

  const applyAmount=()=>{

    if(!amountGoal)return;

    const amount=Number(amountValue);

    if(!Number.isFinite(amount)||amount<=0){
      Alert.alert(
        "Invalid amount",
        "Enter an amount greater than ₹0."
      );
      return;
    }

    const next=
      amountMode==="add"
        ? amountGoal.current+amount
        : amountGoal.current-amount;

    if(next>amountGoal.target){
      Alert.alert(
        "Amount exceeds target",
        `You can add at most ${formatINR(
          amountGoal.target-amountGoal.current
        )}.`
      );
      return;
    }

    if(next<0){
      Alert.alert(
        "Invalid amount",
        `You can remove at most ${formatINR(
          amountGoal.current
        )}.`
      );
      return;
    }

    const prevPct = Math.floor((amountGoal.current / amountGoal.target) * 100);
    const nextPct = Math.floor((next / amountGoal.target) * 100);

    updateGoal(amountGoal.id,{
      current:next
    });

    closeAmountModal();

    if (amountMode === "add") {
      const milestones = [100, 75, 50, 25];
      const crossed = milestones.find((m) => prevPct < m && nextPct >= m);
      if (crossed) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setCelebrationGoal({
          goalName: amountGoal.name,
          milestone: crossed,
          target: amountGoal.target,
        });
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  };

  const confirmDelete=(goal:Goal)=>{
    Alert.alert(
      "Delete goal?",
      `${goal.name}\n${formatINR(goal.current)} of ${formatINR(goal.target)}`,
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Delete",
          style:"destructive",
          onPress:()=>deleteGoal(goal.id)
        }
      ]
    );
  };

  const refresh=async()=>{
    if(busy)return;

    setBusy(true);

    try{
      await refreshGoals();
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
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={busy}
            onRefresh={refresh}
          />
        }
      >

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
              Goals
            </Text>

            <Text style={s.sub}>
              Give every important rupee a purpose.
            </Text>
          </View>

          


          {goals.length > 0 && (
            <Pressable
              style={s.add}
              onPress={openCreate}
              accessibilityRole="button"
              accessibilityLabel="Create a financial goal"
            >
              <Ionicons
                name="add"
                size={25}
                color={colors.onPrimary}
              />
            </Pressable>
          )}

        </View>

        <View style={s.overview}>

          <View>
            <Text style={s.overviewLabel}>
              TOTAL SAVED
            </Text>

            <Text style={s.overviewValue}>
              {formatINR(totalCurrent)}
            </Text>
          </View>

          <View style={s.overviewRight}>
            <Text style={s.overviewLabel}>
              TARGET
            </Text>

            <Text style={s.overviewTarget}>
              {formatINR(totalTarget)}
            </Text>
          </View>

        </View>

        {goals.map(goal=>{

          const insight=getGoalInsight(goal);
          const percentage=insight.percentage;
          const remaining=insight.remaining;

          return(
            <View
              key={goal.id}
              style={s.card}
            >

              <View style={s.cardTop}>

                <View style={s.goalIcon}>
                  <Ionicons
                    name="flag-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>

                <View style={{flex:1}}>

                  <Text style={s.name}>
                    {goal.name}
                  </Text>

                  {goal.deadline&&(
                    <Text style={s.deadline}>
                      Target: {goal.deadline}
                    </Text>
                  )}

                </View>

                <Text style={s.pct}>
                  {Math.round(percentage)}%
                </Text>

              </View>

              <View style={s.track}>
                <View
                  style={[
                    s.progress,
                    {width:`${percentage}%`}
                  ]}
                />
              </View>

              {/* Milestone Indicator Badge */}
              {percentage >= 100 ? (
                <View style={s.milestone100Badge}>
                  <Ionicons name="trophy" size={13} color="#FBBF24" />
                  <Text style={s.milestone100Text}>🏆 Milestone: Goal Fully Achieved!</Text>
                </View>
              ) : percentage >= 75 ? (
                <View style={s.milestone75Badge}>
                  <Ionicons name="flame" size={13} color="#F97316" />
                  <Text style={s.milestone75Text}>🔥 Final Stretch: 75% Milestone Reached</Text>
                </View>
              ) : percentage >= 50 ? (
                <View style={s.milestone50Badge}>
                  <Ionicons name="flash" size={13} color="#10B981" />
                  <Text style={s.milestone50Text}>⚡ Halfway Mark: 50% Funded</Text>
                </View>
              ) : percentage >= 25 ? (
                <View style={s.milestone25Badge}>
                  <Ionicons name="leaf" size={13} color="#34D399" />
                  <Text style={s.milestone25Text}>🌱 Strong Start: 25% Achieved</Text>
                </View>
              ) : null}

              <View style={s.statusRow}>

                <View
                  style={[
                    s.statusBadge,
                    insight.status==="completed"
                      ? s.statusCompleted
                      : insight.status==="at_risk"
                        ? s.statusRisk
                        : insight.status==="overdue"
                          ? s.statusOverdue
                          : s.statusTrack
                  ]}
                >
                  <Text
                    style={[
                      s.statusText,
                      insight.status==="completed"
                        ? s.statusCompletedText
                        : insight.status==="at_risk"
                          ? s.statusRiskText
                          : insight.status==="overdue"
                            ? s.statusOverdueText
                            : s.statusTrackText
                    ]}
                  >
                    {insight.statusLabel}
                  </Text>
                </View>

                <Text style={s.goalInsight}>
                  {insight.daysRemaining===null
                    ? "No deadline"
                    : insight.status==="completed"
                      ? "Goal completed"
                      : insight.daysRemaining<0
                        ? `${Math.abs(insight.daysRemaining)} days overdue`
                        : `${insight.daysRemaining} days remaining`}
                </Text>

              </View>

              {insight.requiredMonthly!==null &&
                insight.status!=="completed" &&
                insight.status!=="overdue" && (
                  <View style={s.requiredBox}>
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text style={s.requiredText}>
                      Save {formatINR(insight.requiredMonthly)} / month to reach this goal on time
                    </Text>
                  </View>
              )}

              <View style={s.moneyRow}>

                <View>
                  <Text style={s.moneyLabel}>
                    SAVED
                  </Text>

                  <Text style={s.moneyValue}>
                    {formatINR(goal.current)}
                  </Text>
                </View>

                <View style={s.moneyRight}>
                  <Text style={s.moneyLabel}>
                    REMAINING
                  </Text>

                  <Text style={s.moneyValue}>
                    {formatINR(remaining)}
                  </Text>
                </View>

              </View>

              {/* Quick Deposit / Top Up Action */}
              <Pressable
                style={s.quickDepositBtn}
                onPress={() => openAmountModal(goal, "add")}
              >
                <Ionicons name="sparkles" size={15} color={colors.onPrimary} />
                <Text style={s.quickDepositBtnText}>Deposit to Goal</Text>
              </Pressable>

              <View style={s.actions}>

                <Pressable
                  style={s.secondaryButton}
                  onPress={()=>openAmountModal(goal,"add")}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={s.secondaryText}>
                    Add
                  </Text>
                </Pressable>

                <Pressable
                  style={s.secondaryButton}
                  onPress={()=>openAmountModal(goal,"remove")}
                >
                  <Ionicons
                    name="remove-circle-outline"
                    size={18}
                    color={colors.secondary}
                  />
                  <Text style={s.secondaryText}>
                    Remove
                  </Text>
                </Pressable>

                <Pressable
                  style={s.secondaryButton}
                  onPress={()=>openEdit(goal)}
                >
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={s.secondaryText}>
                    Edit
                  </Text>
                </Pressable>

                <Pressable
                  style={s.deleteButton}
                  onPress={()=>confirmDelete(goal)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${goal.name} goal`}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.red}
                  />
                </Pressable>

              </View>

            </View>
          );
        })}

        {!goals.length&&(
          <View style={s.empty}>

            <Ionicons
              name="flag-outline"
              size={48}
              color={colors.muted}
            />

            <Text style={s.emptyTitle}>
              No goals yet
            </Text>

            <Text style={s.emptyText}>
              Create your first financial goal and start tracking progress.
            </Text>

            <Pressable
              style={s.emptyButton}
              onPress={openCreate}
              accessibilityRole="button"
              accessibilityLabel="Create your first financial goal"
            >
              <Ionicons
                name="add"
                size={18}
                color={colors.onPrimary}
              />

              <Text style={s.emptyButtonText}>
                Create goal
              </Text>
            </Pressable>

          </View>
        )}

      </ScrollView>

      <Modal
        visible={amountModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeAmountModal}
      >
        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >

          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>

            <View style={s.sheetHead}>

              <View>
                <Text style={s.sheetTitle}>
                  {amountMode==="add"
                    ? "Add money"
                    : "Remove money"}
                </Text>

                <Text style={s.sheetSub}>
                  {amountGoal?.name||"Goal"}
                </Text>
              </View>

              <Pressable onPress={closeAmountModal}>
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            {amountGoal&&(
              <View style={s.amountInfo}>

                <View>
                  <Text style={s.moneyLabel}>
                    CURRENTLY SAVED
                  </Text>

                  <Text style={s.amountInfoValue}>
                    {formatINR(amountGoal.current)}
                  </Text>
                </View>

                <View style={s.amountInfoRight}>
                  <Text style={s.moneyLabel}>
                    TARGET
                  </Text>

                  <Text style={s.amountInfoValue}>
                    {formatINR(amountGoal.target)}
                  </Text>
                </View>

              </View>
            )}

            <TextInput
              value={amountValue}
              onChangeText={setAmountValue}
              keyboardType="decimal-pad"
              autoFocus
              placeholder="Amount ₹"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <Pressable
              style={[
                s.save,
                amountMode==="remove" && {
                  backgroundColor:colors.red
                }
              ]}
              onPress={applyAmount}
            >
              <Text style={[s.saveText, amountMode === "remove" && { color: "#FFFFFF" }]}>
                {amountMode==="add"
                  ? "Add money"
                  : "Remove money"}
              </Text>
            </Pressable>

          </View>

        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeForm}
      >
        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >

          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>

            <View style={s.sheetHead}>

              <View>
                <Text style={s.sheetTitle}>
                  {editing?"Edit goal":"New goal"}
                </Text>

                <Text style={s.sheetSub}>
                  Track a specific financial target.
                </Text>
              </View>

              <Pressable
                onPress={closeForm}
                accessibilityRole="button"
                accessibilityLabel={editing ? "Close edit goal form" : "Close new goal form"}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Goal name"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={target}
              onChangeText={setTarget}
              keyboardType="decimal-pad"
              placeholder="Target amount ₹"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={current}
              onChangeText={setCurrent}
              keyboardType="decimal-pad"
              placeholder="Already saved ₹"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={deadline}
              onChangeText={setDeadline}
              placeholder="Deadline YYYY-MM-DD (optional)"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <Pressable
              style={s.save}
              onPress={save}
              accessibilityRole="button"
              accessibilityLabel={editing ? "Save goal changes" : "Create goal"}
            >
              <Text style={s.saveText}>
                {editing?"Save changes":"Create goal"}
              </Text>
            </Pressable>

          </View>

        </KeyboardAvoidingView>
      </Modal>

      {/* Savings Goal Milestone Celebration Modal */}
      <Modal
        visible={!!celebrationGoal}
        transparent
        animationType="fade"
        onRequestClose={() => setCelebrationGoal(null)}
      >
        <View style={s.celebrationOverlay}>
          <View style={s.celebrationCard}>
            <View style={s.celebrationIconCircle}>
              <Ionicons
                name={celebrationGoal?.milestone === 100 ? "trophy" : "sparkles"}
                size={38}
                color={celebrationGoal?.milestone === 100 ? "#FBBF24" : "#10B981"}
              />
            </View>
            <Text style={s.celebrationTitle}>
              {celebrationGoal?.milestone === 100
                ? "GOAL ACHIEVED!"
                : `${celebrationGoal?.milestone}% MILESTONE!`}
            </Text>
            <Text style={s.celebrationSub}>
              {celebrationGoal?.milestone === 100
                ? `Incredible! You reached 100% of your ${celebrationGoal.goalName} target (${formatINR(celebrationGoal.target)}). Your financial discipline is paying off!`
                : `Tremendous progress! You crossed the ${celebrationGoal?.milestone}% milestone for ${celebrationGoal?.goalName}. Keep the momentum going!`}
            </Text>

            <Pressable
              style={s.celebrationPrimaryBtn}
              onPress={() => setCelebrationGoal(null)}
            >
              <Text style={s.celebrationPrimaryBtnText}>
                {celebrationGoal?.milestone === 100 ? "Celebrate & Reallocate Leftover" : "Keep Building"}
              </Text>
            </Pressable>
          </View>
        </View>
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
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  head:{
    flexDirection:"row",
    alignItems:"center",
    marginBottom:20
  },

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  sub:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4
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

  overview:{
    backgroundColor:colors.cardElevated,
    borderRadius:20,
    padding:20,
    flexDirection:"row",
    justifyContent:"space-between",
    marginBottom:14,
    borderWidth:1,
    borderColor:colors.border
  },

  overviewLabel:{
    color:colors.secondary,
    fontSize:10,
    fontWeight:"800",
    letterSpacing:.7
  },

  overviewValue:{
    color:colors.text,
    fontSize:25,
    fontWeight:"900",
    marginTop:5
  },

  overviewRight:{
    alignItems:"flex-end"
  },

  overviewTarget:{
    color:colors.text,
    fontSize:17,
    fontWeight:"800",
    marginTop:8
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:17,
    marginBottom:10,
    borderWidth:1,
    borderColor:colors.border
  },

  cardTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  goalIcon:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontSize:15,
    fontWeight:"900",
    color:colors.text
  },

  deadline:{
    fontSize:11,
    color:colors.secondary,
    marginTop:4
  },

  pct:{
    fontSize:17,
    fontWeight:"900",
    color:colors.primary
  },

  track:{
    height:10,
    backgroundColor:colors.lightBlue,
    borderRadius:10,
    overflow:"hidden",
    marginTop:15
  },

  progress:{
    height:"100%",
    backgroundColor:colors.primary,
    borderRadius:10
  },

  statusRow:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginTop:10,
    marginBottom:9
  },

  statusBadge:{
    paddingHorizontal:9,
    paddingVertical:5,
    borderRadius:9
  },

  statusText:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:.5
  },

  statusTrack:{
    backgroundColor:colors.lightBlue
  },

  statusTrackText:{
    color:colors.primary
  },

  statusRisk:{
    backgroundColor:"#FFF3D6"
  },

  statusRiskText:{
    color:"#A56A00"
  },

  statusOverdue:{
    backgroundColor:colors.lightRed
  },

  statusOverdueText:{
    color:colors.red
  },

  statusCompleted:{
    backgroundColor:colors.lightBlue
  },

  statusCompletedText:{
    color:colors.primary
  },

  goalInsight:{
    fontSize:10,
    color:colors.secondary,
    fontWeight:"700"
  },

  requiredBox:{
    flexDirection:"row",
    alignItems:"center",
    backgroundColor:colors.lightBlue,
    borderRadius:11,
    padding:10,
    marginBottom:10
  },

  requiredText:{
    flex:1,
    fontSize:10,
    lineHeight:15,
    color:colors.onLightBlue,
    fontWeight:"700",
    marginLeft:7
  },

  moneyRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    marginTop:13
  },

  moneyRight:{
    alignItems:"flex-end"
  },

  moneyLabel:{
    fontSize:9,
    fontWeight:"800",
    color:colors.secondary,
    letterSpacing:.5
  },

  moneyValue:{
    fontSize:14,
    fontWeight:"800",
    color:colors.text,
    marginTop:3
  },

  actions:{
    flexDirection:"row",
    alignItems:"center",
    marginTop:15,
    gap:7
  },

  secondaryButton:{
    flex:1,
    height:40,
    borderRadius:12,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:5
  },

  secondaryText:{
    fontSize:11,
    fontWeight:"800",
    color:colors.text
  },

  deleteButton:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.lightRed,
    alignItems:"center",
    justifyContent:"center"
  },

  empty:{
    backgroundColor:colors.card,
    borderRadius:20,
    padding:30,
    alignItems:"center",
    marginTop:10,
    borderWidth:1,
    borderColor:colors.border
  },

  emptyTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:12
  },

  emptyText:{
    textAlign:"center",
    fontSize:12,
    lineHeight:18,
    color:colors.secondary,
    marginTop:6
  },

  emptyButton:{
    marginTop:18,
    height:45,
    paddingHorizontal:18,
    borderRadius:14,
    backgroundColor:colors.primary,
    flexDirection:"row",
    alignItems:"center",
    gap:6
  },

  emptyButtonText:{
    color:colors.onPrimary,
    fontWeight:"900"
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(23,32,51,.55)",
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
    alignItems:"flex-start"
  },

  sheetTitle:{
    fontSize:22,
    fontWeight:"900",
    color:colors.text
  },

  sheetSub:{
    fontSize:12,
    color:colors.secondary,
    marginTop:4,
    marginBottom:7
  },

  amountInfo:{
    backgroundColor:colors.background,
    borderRadius:14,
    padding:14,
    marginTop:12,
    flexDirection:"row",
    justifyContent:"space-between"
  },

  amountInfoRight:{
    alignItems:"flex-end"
  },

  amountInfoValue:{
    fontSize:16,
    fontWeight:"900",
    color:colors.text,
    marginTop:4
  },

  input:{
    height:52,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    paddingHorizontal:15,
    fontSize:15,
    color:colors.text,
    marginTop:10
  },

  save:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:15
  },

  saveText:{
    color:colors.onPrimary,
    fontWeight:"900"
  },

  // Milestone Badges
  milestone100Badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(251, 191, 36, 0.15)",
    borderColor: "rgba(251, 191, 36, 0.4)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  milestone100Text: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FBBF24",
    letterSpacing: 0.3,
  },
  milestone75Badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(249, 115, 22, 0.12)",
    borderColor: "rgba(249, 115, 22, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  milestone75Text: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FB923C",
  },
  milestone50Badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(16, 185, 129, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  milestone50Text: {
    fontSize: 11,
    fontWeight: "800",
    color: "#34D399",
  },
  milestone25Badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  milestone25Text: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },

  // Quick Deposit Action
  quickDepositBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 12,
    marginBottom: 6,
  },
  quickDepositBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.onPrimary,
    letterSpacing: 0.3,
  },

  // Celebration Modal Styles
  celebrationOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  celebrationCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#0B130E",
    borderColor: "rgba(16, 185, 129, 0.35)",
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  celebrationIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(251, 191, 36, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  celebrationTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FBBF24",
    letterSpacing: 0.5,
    textAlign: "center",
    marginBottom: 8,
  },
  celebrationSub: {
    fontSize: 13,
    color: "#A7F3D0",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  celebrationPrimaryBtn: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  celebrationPrimaryBtnText: {
    fontSize: 13.5,
    fontWeight: "900",
    color: colors.onPrimary,
    letterSpacing: 0.4,
  },

});
