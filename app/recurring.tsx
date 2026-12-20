import {useMemo,useState} from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ThemeColors,useTheme} from "@/constants/theme";
import {formatINR, parseLedgerDate} from "@/lib/finance";
import {RecurringRule,useFinanceStore} from "@/lib/store";
import {createId} from "@/lib/id";
import {showAlert,confirmAction} from "@/lib/dialog";

const categories=[
  "Subscription",
  "Bills",
  "Food",
  "Shopping",
  "Transport",
  "Education",
  "Entertainment",
  "Healthcare",
  "Rent",
  "Travel",
  "Other"
];

const frequencies=[
  {key:"weekly" as const,label:"Weekly"},
  {key:"monthly" as const,label:"Monthly"},
  {key:"yearly" as const,label:"Yearly"}
];

export default function Recurring(){
  const {colors,isLight}=useTheme();
  const s=useMemo(()=>createStyles(colors,isLight),[colors,isLight]);
  const {
    recurring,
    accounts,
    hideBalances,
    addRecurring,
    updateRecurring,
    deleteRecurring
  }=useFinanceStore();
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const insets = useSafeAreaInsets();
  const [show,setShow]=useState(false);
  const [editing,setEditing]=useState<RecurringRule|null>(null);
  const [name,setName]=useState("");
  const [amount,setAmount]=useState("");
  const [category,setCategory]=useState("Subscription");
  const [type,setType]=useState<"income"|"expense">("expense");
  const [frequency,setFrequency]=useState<RecurringRule["frequency"]>("monthly");
  const [accountId,setAccountId]=useState(accounts[0]?.id||"");
  const [merchant,setMerchant]=useState("");
  const [startDateInput,setStartDateInput]=useState(()=>new Date().toISOString().slice(0,10));
  const [active,setActive]=useState(true);
  const [busy,setBusy]=useState(false);

  const activeRules=useMemo(
    ()=>recurring.filter(r=>r.active),
    [recurring]
  );

  const monthlyEquivalent=useMemo(()=>{
    return activeRules.reduce((sum,r)=>{
      if(r.frequency==="weekly")return sum+r.amount*52/12;
      if(r.frequency==="yearly")return sum+r.amount/12;
      return sum+r.amount;
    },0);
  },[activeRules]);

  const reset=()=>{
    setEditing(null);
    setName("");
    setAmount("");
    setCategory("Subscription");
    setType("expense");
    setFrequency("monthly");
    setAccountId(accounts[0]?.id||"");
    setMerchant("");
    setStartDateInput(new Date().toISOString().slice(0,10));
    setActive(true);
  };

  const openCreate=()=>{
    reset();
    setShow(true);
  };

  const openEdit=(rule:RecurringRule)=>{
    setEditing(rule);
    setName(rule.name);
    setAmount(String(rule.amount));
    setCategory(rule.category);
    setType(rule.type);
    setFrequency(rule.frequency);
    setAccountId(rule.accountId);
    setMerchant(rule.merchant||"");
    setStartDateInput(String(rule.nextRun||"").slice(0,10)||new Date().toISOString().slice(0,10));
    setActive(rule.active);
    setShow(true);
  };

  const close=()=>{
    if(busy)return;
    setShow(false);
    reset();
  };

  const save=()=>{
    const n=Number(amount);
    const trimmedDate=startDateInput.trim();
    const localDay=parseLedgerDate(trimmedDate);
    if(
      !name.trim()||
      !Number.isFinite(n)||
      n<=0||
      !accountId||
      !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)||
      !localDay
    ){
      showAlert(
        "Invalid recurring rule",
        "Enter a name, valid amount, valid date (YYYY-MM-DD), and account."
      );
      return;
    }
    const parsedDate=new Date(localDay.getFullYear(),localDay.getMonth(),localDay.getDate(),9,0,0,0);

    setBusy(true);

    try{
      if(editing){
        updateRecurring(
          editing.id,
          {
            name:name.trim(),
            accountId,
            amount:n,
            type,
            category,
            merchant:merchant.trim()||undefined,
            frequency,
            nextRun:parsedDate.toISOString(),
            active
          }
        );
      }else{
        addRecurring({
          id:createId(),
          name:name.trim(),
          accountId,
          amount:n,
          type,
          category,
          merchant:merchant.trim()||undefined,
          frequency,
          nextRun:parsedDate.toISOString(),
          active
        });
      }

      setShow(false);
      reset();
    }finally{
      setBusy(false);
    }
  };

  const confirmDelete=(rule:RecurringRule)=>{
    void confirmAction({
      title:"Delete recurring rule?",
      message:`${rule.name} will be removed.`,
      confirmLabel:"Delete",
      destructive:true,
    }).then((confirmed)=>{
      if(confirmed)deleteRecurring(rule.id);
    });
  };

  const toggleActive=(rule:RecurringRule)=>{
    updateRecurring(
      rule.id,
      {active:!rule.active}
    );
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
            <Text style={s.title}>Recurring</Text>
            <Text style={s.sub}>
              Automate predictable money events.
            </Text>
          </View>

          <Pressable
            style={s.add}
            onPress={openCreate}
            accessibilityRole="button"
            accessibilityLabel="Add recurring rule"
          >
            <Ionicons
              name="add"
              size={25}
              color={isLight ? "#FFFFFF" : "#07111D"}
            />
          </Pressable>
        </View>

        <View style={s.summary}>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>
              ACTIVE RULES
            </Text>
            <Text style={s.summaryValue}>
              {activeRules.length}
            </Text>
          </View>

          <View style={s.divider}/>

          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>
              MONTHLY EQUIVALENT
            </Text>
            <Text style={s.summaryValue}>
              {mask(monthlyEquivalent)}
            </Text>
          </View>
        </View>

        {recurring.length===0&&(
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Ionicons
                name="repeat-outline"
                size={30}
                color={colors.primary}
              />
            </View>
            <Text style={s.emptyTitle}>
              No recurring rules
            </Text>
            <Text style={s.emptyText}>
              Add subscriptions, bills, salary,
              investments or other predictable
              money events.
            </Text>
            <Pressable
              style={s.emptyButton}
              onPress={openCreate}
              accessibilityRole="button"
              accessibilityLabel="Add recurring rule"
            >
              <Text style={s.emptyButtonText}>
                Add recurring rule
              </Text>
            </Pressable>
          </View>
        )}

        {recurring.map(rule=>{
          const account=accounts.find(
            a=>a.id===rule.accountId
          );

          return(
            <Pressable
              key={rule.id}
              style={[
                s.card,
                !rule.active&&s.cardInactive
              ]}
              onPress={()=>openEdit(rule)}
              onLongPress={()=>confirmDelete(rule)}
              accessibilityRole="button"
              accessibilityLabel={`Edit recurring rule: ${rule.name}, ${formatINR(rule.amount)}`}
              accessibilityHint="Long press to delete this rule."
            >
              <View
                style={[
                  s.icon,
                  rule.type==="income"
                    ?s.incomeIcon
                    :s.expenseIcon
                ]}
              >
                <Ionicons
                  name={
                    rule.type==="income"
                      ?"arrow-down-outline"
                      :"repeat-outline"
                  }
                  size={19}
                  color={
                    rule.type==="income"
                      ?colors.primary
                      :colors.red
                  }
                />
              </View>

              <View style={{flex:1}}>
                <View style={s.nameRow}>
                  <Text style={s.name}>
                    {rule.name}
                  </Text>

                  {!rule.active&&(
                    <View style={s.paused}>
                      <Text style={s.pausedText}>
                        PAUSED
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={s.meta}>
                  {rule.frequency} · next{" "}
                  {new Date(
                    rule.nextRun
                  ).toLocaleDateString("en-IN")}
                </Text>

                <Text style={s.meta}>
                  {rule.category}
                  {account
                    ?` · ${account.name}`
                    :""
                  }
                </Text>
              </View>

              <View style={s.amountBox}>
                <Text
                  style={[
                    s.amount,
                    rule.type==="income"&&s.incomeAmount
                  ]}
                >
                  {hideBalances ? "••••••" : `${rule.type==="income"?"+":"-"}${formatINR(rule.amount)}`}
                </Text>

                <Switch
                  value={rule.active}
                  onValueChange={()=>toggleActive(rule)}
                  accessibilityLabel={`${rule.name} recurring rule active`}
                  trackColor={{
                    false:colors.border,
                    true:colors.lightBlue
                  }}
                  thumbColor={
                    rule.active
                      ?colors.primary
                      :"#fff"
                  }
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal visible={show} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={s.row}>
              <Text style={s.sheetTitle}>
                {editing
                  ?"Edit recurring rule"
                  :"New recurring rule"}
              </Text>

              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Close recurring rule form"
              >
                <Ionicons
                  name="close"
                  size={24}
                  color={colors.secondary}
                />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Name"
                placeholderTextColor={colors.muted}
                style={s.input}
                accessibilityLabel="Name"
                accessibilityHint="Required for a recurring rule."
              />

              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="Amount ₹"
                placeholderTextColor={colors.muted}
                style={s.input}
                accessibilityLabel="Amount in rupees"
                accessibilityHint="Enter an amount greater than zero."
              />

              <TextInput
                value={merchant}
                onChangeText={setMerchant}
                placeholder="Merchant (optional)"
                placeholderTextColor={colors.muted}
                style={s.input}
                accessibilityLabel="Merchant, optional"
              />

              <Text style={s.fieldLabel}>
                NEXT RUN DATE (YYYY-MM-DD)
              </Text>
              <TextInput
                value={startDateInput}
                onChangeText={setStartDateInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                style={s.input}
                accessibilityLabel="Next run date"
              />

              <Text style={s.fieldLabel}>
                TYPE
              </Text>

              <View style={s.chips}>
                {(["expense","income"] as const).map(t=>(
                  <Pressable
                    key={t}
                    onPress={()=>setType(t)}
                    accessibilityRole="button"
                    accessibilityLabel={t==="expense"?"Expense":"Income"}
                    accessibilityState={{selected:type===t}}
                    style={[
                      s.chip,
                      type===t&&s.activeChip
                    ]}
                  >
                    <Text
                      style={[
                        s.chipText,
                        type===t&&s.activeChipText
                      ]}
                    >
                      {t==="expense"
                        ?"Expense"
                        :"Income"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.fieldLabel}>
                FREQUENCY
              </Text>

              <View style={s.chips}>
                {frequencies.map(f=>(
                  <Pressable
                    key={f.key}
                    onPress={()=>setFrequency(f.key)}
                    accessibilityRole="button"
                    accessibilityLabel={f.label}
                    accessibilityState={{selected:frequency===f.key}}
                    style={[
                      s.chip,
                      frequency===f.key&&s.activeChip
                    ]}
                  >
                    <Text
                      style={[
                        s.chipText,
                        frequency===f.key&&s.activeChipText
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.fieldLabel}>
                CATEGORY
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                <View style={s.chips}>
                  {categories.map(c=>(
                    <Pressable
                      key={c}
                      onPress={()=>setCategory(c)}
                      accessibilityRole="button"
                      accessibilityLabel={`${c} category`}
                      accessibilityState={{selected:category===c}}
                      style={[
                        s.chip,
                        category===c&&s.activeChip
                      ]}
                    >
                      <Text
                        style={[
                          s.chipText,
                          category===c&&s.activeChipText
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <Text style={s.fieldLabel}>
                ACCOUNT
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                <View style={s.chips}>
                  {accounts.length===0 ? (
                    <Pressable
                      style={s.emptyButton}
                      onPress={()=>router.push("/(tabs)/accounts")}
                      accessibilityRole="button"
                      accessibilityLabel="Add an account"
                      accessibilityHint="An account is required to create a recurring rule."
                    >
                      <Text style={s.emptyButtonText}>Add an account</Text>
                    </Pressable>
                  ) : accounts.map(a=>(
                    <Pressable
                      key={a.id}
                      onPress={()=>setAccountId(a.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${a.name} account`}
                      accessibilityState={{selected:accountId===a.id}}
                      style={[
                        s.chip,
                        accountId===a.id&&s.activeChip
                      ]}
                    >
                      <Text
                        style={[
                          s.chipText,
                          accountId===a.id&&s.activeChipText
                        ]}
                      >
                        {a.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <View style={s.activeRow}>
                <View style={{flex:1}}>
                  <Text style={s.activeTitle}>
                    Active
                  </Text>
                  <Text style={s.activeSub}>
                    Run this rule automatically
                  </Text>
                </View>

                <Switch
                  value={active}
                  onValueChange={setActive}
                  accessibilityLabel="Recurring rule active"
                  accessibilityHint="When enabled, FinanceOS includes this rule in recurring reminders."
                  trackColor={{
                    false:colors.border,
                    true:colors.lightBlue
                  }}
                  thumbColor={
                    active
                      ?colors.primary
                      :"#fff"
                  }
                />
              </View>

              <Pressable
                style={s.save}
                onPress={save}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={editing?"Save recurring rule changes":"Create recurring rule"}
                accessibilityState={{disabled:busy}}
              >
                <Text style={s.saveText}>
                  {busy
                    ?"Saving..."
                    :editing
                      ?"Save changes"
                      :"Create rule"}
                </Text>
              </Pressable>

              {editing&&(
                <Pressable
                  style={s.deleteButton}
                  onPress={()=>{
                    close();
                    confirmDelete(editing);
                  }}
                >
                  <Text style={s.deleteText}>
                    Delete rule
                  </Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const createStyles=(colors:ThemeColors,isLight:boolean)=>StyleSheet.create({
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

  add:{
    width:46,
    height:46,
    borderRadius:16,
    backgroundColor:isLight?colors.primaryDeep:colors.primary,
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
    backgroundColor:colors.deepBlue,
    borderRadius:20,
    padding:18,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:14
  },

  summaryItem:{
    flex:1
  },

  summaryLabel:{
    fontSize:9,
    fontWeight:"800",
    letterSpacing:1,
    color:isLight?colors.secondary:"#DCE9FF"
  },

  summaryValue:{
    fontSize:21,
    fontWeight:"900",
    color:colors.text,
    marginTop:5
  },

  divider:{
    width:1,
    height:38,
    backgroundColor:colors.border,
    marginHorizontal:14
  },

  empty:{
    backgroundColor:colors.card,
    borderRadius:20,
    padding:25,
    alignItems:"center",
    marginTop:4
  },

  emptyIcon:{
    width:60,
    height:60,
    borderRadius:18,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  emptyTitle:{
    fontSize:19,
    fontWeight:"900",
    color:colors.text,
    marginTop:12
  },

  emptyText:{
    fontSize:12,
    color:colors.secondary,
    textAlign:"center",
    lineHeight:18,
    marginTop:6
  },

  emptyButton:{
    backgroundColor:isLight?colors.primaryDeep:colors.primary,
    borderRadius:13,
    paddingHorizontal:18,
    paddingVertical:12,
    marginTop:15
  },

  emptyButtonText:{
    color:isLight?"#FFFFFF":"#07111D",
    fontWeight:"900"
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8
  },

  cardInactive:{
    opacity:.62
  },

  icon:{
    width:40,
    height:40,
    borderRadius:12,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  incomeIcon:{
    backgroundColor:colors.lightBlue
  },

  expenseIcon:{
    backgroundColor:colors.lightRed
  },

  nameRow:{
    flexDirection:"row",
    alignItems:"center",
    gap:7
  },

  name:{
    fontWeight:"800",
    color:colors.text,
    flexShrink:1
  },

  meta:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  paused:{
    backgroundColor:colors.background,
    borderRadius:7,
    paddingHorizontal:6,
    paddingVertical:3
  },

  pausedText:{
    fontSize:7,
    fontWeight:"900",
    color:colors.secondary
  },

  amountBox:{
    alignItems:"flex-end",
    marginLeft:8
  },

  amount:{
    fontWeight:"900",
    color:colors.red,
    marginBottom:4
  },

  incomeAmount:{
    color:colors.primary
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(23,32,51,.55)",
    justifyContent:"flex-end"
  },

  sheet:{
    maxHeight:"92%",
    backgroundColor:colors.card,
    borderTopLeftRadius:26,
    borderTopRightRadius:26,
    padding:20,
    paddingBottom:35
  },

  row:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  sheetTitle:{
    fontSize:22,
    fontWeight:"900",
    color:colors.text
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

  fieldLabel:{
    fontSize:10,
    fontWeight:"900",
    color:colors.secondary,
    letterSpacing:1,
    marginTop:16,
    marginBottom:7
  },

  chips:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:7
  },

  chip:{
    paddingHorizontal:13,
    paddingVertical:9,
    borderRadius:20,
    backgroundColor:colors.background
  },

  activeChip:{
    backgroundColor:colors.lightBlue
  },

  chipText:{
    fontSize:11,
    color:colors.secondary
  },

  activeChipText:{
    color:colors.primary,
    fontWeight:"800"
  },

  activeRow:{
    flexDirection:"row",
    alignItems:"center",
    marginTop:18,
    paddingVertical:8
  },

  activeTitle:{
    fontWeight:"800",
    color:colors.text
  },

  activeSub:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  save:{
    height:52,
    borderRadius:15,
    backgroundColor:isLight?colors.primaryDeep:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:12
  },

  saveText:{
    color:isLight?"#FFFFFF":"#07111D",
    fontWeight:"900"
  },

  deleteButton:{
    height:48,
    borderRadius:14,
    borderWidth:1,
    borderColor:colors.red,
    alignItems:"center",
    justifyContent:"center",
    marginTop:10
  },

  deleteText:{
    color:colors.red,
    fontWeight:"900"
  }
});
