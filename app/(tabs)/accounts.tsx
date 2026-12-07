import { logger } from "@/lib/logger";
import {useMemo,useState} from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View, RefreshControl} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {safeGoBack} from "@/lib/navigationBack";
import {colors, useTheme, ThemeColors} from "@/constants/theme";
import {formatCurrency} from "@/lib/finance";
import {useFinanceStore} from "@/lib/store";
import {Account,AccountType} from "@/lib/types";

function createAccountId(){
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    c=>{
      const r=Math.random()*16|0;
      const v=c==="x"?r:(r&0x3)|0x8;
      return v.toString(16);
    }
  );
}

const types:AccountType[]=[
  "bank",
  "cash",
  "credit_card",
  "wallet",
  "investment"
];

type Filter="all"|"archived"|AccountType;

function typeLabel(type:AccountType){
  switch(type){
    case "credit_card":return "Card";
    case "investment":return "Investment";
    default:return type.charAt(0).toUpperCase()+type.slice(1);
  }
}

function iconFor(type:AccountType){
  switch(type){
    case "bank":return "business-outline";
    case "cash":return "cash-outline";
    case "credit_card":return "card-outline";
    case "wallet":return "wallet-outline";
    case "investment":return "trending-up-outline";
    default:return "wallet-outline";
  }
}

export default function Accounts(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const {
    accounts,
    archivedAccounts,
    transactions,
    recurring,
    savingsSweeps,
    addAccount,
    updateAccount,
    addTransaction,
    deleteAccount,
    archiveAccount,
    restoreAccount,
    refreshAccounts,
    triggerFullFinancialSync,
    isAutoSyncing,
    hideBalances,
    hiddenAccountBalanceIds,
    setAccountBalanceHidden,
  }=useFinanceStore();

  const insets = useSafeAreaInsets();
  const[show,setShow]=useState(false);
  const[edit,setEdit]=useState<Account|null>(null);
  const[search,setSearch]=useState("");
  const[filter,setFilter]=useState<Filter>("all");
  const[refreshing,setRefreshing]=useState(false);

  const[name,setName]=useState("");
  const[institution,setInstitution]=useState("");
  const[balance,setBalance]=useState("");
  const[type,setType]=useState<AccountType>("bank");
  const[recordBalanceDiff,setRecordBalanceDiff]=useState(true);

  const totalBalance=useMemo(
    ()=>accounts.reduce((sum,a)=>sum+a.balance,0),
    [accounts]
  );

  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();
    const source=filter==="archived"?archivedAccounts:accounts;

    return source.filter(a=>{
      const matchesType=
        filter==="all" || filter==="archived" || a.type===filter;

      const matchesSearch=
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        typeLabel(a.type).toLowerCase().includes(q);

      return matchesType && matchesSearch;
    });
  },[accounts,archivedAccounts,search,filter]);

  const open=(account?:Account)=>{
    logger.info("ACCOUNTS OPEN CALLED");

    setEdit(account||null);
    setName(account?.name||"");
    setInstitution(account?.institution||"");
    setBalance(account?String(account.balance):"");
    setType(account?.type||"bank");
    setRecordBalanceDiff(true);

    logger.info("ACCOUNTS SETTING SHOW TRUE");
    setShow(true);
  };

  const close=()=>{
    setShow(false);
    setEdit(null);
    setName("");
    setInstitution("");
    setBalance("");
    setType("bank");
  };

  const save=()=>{
    if(!name.trim()){
      Alert.alert("Account name required","Please enter an account name.");
      return;
    }

    const parsed=Number(balance);

    if(!Number.isFinite(parsed)){
      Alert.alert("Invalid balance","Please enter a valid balance.");
      return;
    }

    if(edit){
      const delta=parsed-edit.balance;
      if(recordBalanceDiff && Math.abs(delta)>=0.01){
        updateAccount(edit.id,{
          name:name.trim(),
          institution:institution.trim()||"Personal",
          type
        });
        const isInflow=delta>0;
        void addTransaction({
          id:createAccountId(),
          accountId:edit.id,
          amount:Number(Math.abs(delta).toFixed(2)),
          type:isInflow?"income":"expense",
          category:"Other",
          merchant:isInflow?"Unrecorded Credit (Balance Sync)":"Unrecorded Expense (Balance Sync)",
          paymentMethod:type==="credit_card"?"Credit Card":type==="cash"?"Cash":"UPI",
          note:`Real balance updated to ${formatCurrency(parsed,false)} (caught missed SMS/alert)`,
          date:new Date().toISOString(),
          source:"manual",
          tags:["balance_sync","missing_sms"],
        });
      }else{
        updateAccount(edit.id,{
          name:name.trim(),
          institution:institution.trim()||"Personal",
          balance:parsed,
          type
        });
      }
    }else{
      addAccount({
        id:createAccountId(),
        name:name.trim(),
        institution:institution.trim()||"Personal",
        type,
        balance:parsed,
        connected:false
      });
    }

    close();
  };

  const confirmDelete=(account:Account)=>{
    const linkedTransactions=transactions.filter(transaction=>
      transaction.accountId===account.id||transaction.destinationAccountId===account.id
    ).length;
    const linkedRecurring=recurring.filter(rule=>rule.accountId===account.id).length;
    const linkedSweeps=savingsSweeps.filter(sweep=>sweep.destinationAccountId===account.id).length+
      Number(useFinanceStore.getState().savingsSweepSourceAccountId===account.id)+
      Number(useFinanceStore.getState().savingsSweepDestinationAccountId===account.id);

    if(linkedTransactions>0&&!linkedRecurring&&!linkedSweeps){
      Alert.alert(
        "Keep this account’s history?",
        `${linkedTransactions} saved transaction(s) still use this account. Archive it to remove it from active balances and payment choices while keeping its history. You can restore it from the Archived filter.`,
        [
          {text:"Cancel",style:"cancel"},
          {text:"Archive account",onPress:()=>{
            if(!archiveAccount(account.id))Alert.alert("Could not archive account","Update any recurring rules or Savings setup that still uses this account, then try again.");
          }},
        ]
      );
      return;
    }

    Alert.alert(
      "Delete account?",
      `This will remove "${account.name}" from Finance OS.`,
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Delete",
          style:"destructive",
          onPress:()=>{
            const removed=deleteAccount(account.id);
            if(!removed){
              const references=[];
              if(linkedTransactions)references.push(`${linkedTransactions} transaction(s)`);
              if(linkedRecurring)references.push(`${linkedRecurring} recurring rule(s)`);
              if(linkedSweeps)references.push("Savings automation");
              Alert.alert(
                "Account is in use",
                `${references.join(", ")||"Saved records"} still use this account. Update recurring rules or Savings automation first. Transaction history is kept safe.`
              );
            }else{
              Alert.alert("Account deleted", `${account.name} was removed.`);
            }
          }
        }
      ]
    );
  };

  const showingArchived=filter==="archived";

  const refresh=async()=>{
    if(refreshing)return;

    setRefreshing(true);

    try{
      await Promise.all([
        refreshAccounts(),
        triggerFullFinancialSync().catch(() => {}),
      ]);
    }catch{
      Alert.alert(
        "Refresh failed",
        "Finance OS could not refresh your accounts."
      );
    }finally{
      setRefreshing(false);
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
          refreshing={refreshing}
          onRefresh={refresh}
        />
      }>

        {/* HEADER */}
        <View style={s.head}>
          <Pressable
            style={s.backBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            onPress={() => safeGoBack("/finance-more")}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <View style={{flex:1, marginLeft: 12}}>
            <Text style={s.title}>Accounts</Text>
            <Text style={s.sub}>
              Every place your money lives.
            </Text>
          </View>

          <View style={s.headerActions}>
            


            <TouchableOpacity
              style={s.syncHeaderBtn}
              activeOpacity={0.7}
              onPress={async () => {
                try {
                  const res = await triggerFullFinancialSync();
                  Alert.alert(
                    res.success ? "Cloud Sync Complete" : "Sync Not Complete",
                    res.success
                      ? `Synced ${res.accountsSynced ?? 0} local account record(s) with your cloud backup.`
                      : res.message
                  );
                } catch (err: any) {
                  Alert.alert("Sync Error", err?.message || "Failed to sync accounts.");
                }
              }}
              disabled={isAutoSyncing}
              accessibilityRole="button"
              accessibilityLabel="Sync cloud records"
            >
              {isAutoSyncing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="sync-outline" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={s.add}
              activeOpacity={0.7}
              onPress={()=>{
                logger.info("ADD ACCOUNT TOUCHABLE PRESS");
                open();
              }}
              accessibilityRole="button"
              accessibilityLabel="Add account"
            >
              <Ionicons
                name="add"
                size={25}
                color={colors.onPrimary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* SUMMARY */}
        <View style={s.summary}>
          <View style={s.summaryIcon}>
            <Ionicons
              name="wallet-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <View style={{flex:1}}>
            <Text style={s.summaryLabel}>
              TOTAL BALANCE
            </Text>

            <Text
              style={[
                s.total,
                {
                  color:
                    totalBalance<0
                      ? colors.red
                      : colors.text
                }
              ]}
            >
              {formatCurrency(totalBalance,hideBalances)}
            </Text>

            <Text style={s.accountCount}>
              {accounts.length}{" "}
              {accounts.length===1?"account":"accounts"}
            </Text>
          </View>
        </View>

        {/* SEARCH */}
        <View style={s.searchBox}>
          <Ionicons
            name="search-outline"
            size={20}
            color={colors.muted}
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search accounts..."
            placeholderTextColor={colors.muted}
            style={s.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {search.length>0&&(
            <Pressable
              onPress={()=>setSearch("")}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={colors.muted}
              />
            </Pressable>
          )}
        </View>

        {/* FILTERS */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filters}
        >
          <Pressable
            onPress={()=>setFilter("all")}
            style={[
              s.filterChip,
              filter==="all"&&s.filterActive
            ]}
          >
            <Text
              style={[
                s.filterText,
                filter==="all"&&s.filterTextActive
              ]}
            >
              All
            </Text>
          </Pressable>

          {types.map(t=>(
            <Pressable
              key={t}
              onPress={()=>setFilter(t)}
              style={[
                s.filterChip,
                filter===t&&s.filterActive
              ]}
            >
              <Ionicons
                name={iconFor(t) as any}
                size={15}
                color={
                  filter===t
                    ? colors.primary
                    : colors.secondary
                }
              />

              <Text
                style={[
                  s.filterText,
                  filter===t&&s.filterTextActive
                ]}
              >
                {typeLabel(t)}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={()=>setFilter("archived")}
            style={[s.filterChip,filter==="archived"&&s.filterActive]}
            accessibilityRole="button"
            accessibilityLabel="Show archived accounts"
            accessibilityState={{selected:filter==="archived"}}
          >
            <Ionicons name="archive-outline" size={15} color={filter==="archived"?colors.primary:colors.secondary}/>
            <Text style={[s.filterText,filter==="archived"&&s.filterTextActive]}>Archived</Text>
          </Pressable>
        </ScrollView>

        {/* RESULT COUNT */}
        <View style={s.resultRow}>
          <Text style={s.resultText}>
            {filtered.length}{" "}
            {filtered.length===1?"account":"accounts"}
          </Text>

          {(search||filter!=="all")&&(
            <Pressable
              onPress={()=>{
                setSearch("");
                setFilter("all");
              }}
            >
              <Text style={s.clearText}>
                Clear filters
              </Text>
            </Pressable>
          )}
        </View>

        {/* ACCOUNTS */}
        {filtered.map(account=>(
          <View
            key={account.id}
            style={s.card}
          >
            <View style={s.cardTop}>

              <View
                style={[
                  s.icon,
                  {
                    backgroundColor:
                      account.balance<0
                        ? colors.lightRed
                        : colors.lightBlue
                  }
                ]}
              >
                <Ionicons
                  name={iconFor(account.type) as any}
                  size={22}
                  color={
                    account.balance<0
                      ? colors.red
                      : colors.primary
                  }
                />
              </View>

              <View style={{flex:1, marginRight: 8}}>
                <Text style={s.name} numberOfLines={1}>
                  {account.name}
                </Text>

                <Text style={s.meta} numberOfLines={1}>
                  {account.institution}
                </Text>

                <View style={s.badges}>
                  <View style={s.badge}>
                    <Text style={s.badgeText}>
                      {typeLabel(account.type)}
                    </Text>
                  </View>

                  <View style={s.badge}>
                    <Text style={s.badgeText}>
                      {showingArchived
                        ? "Archived"
                        : account.connected
                        ? "Connected"
                        : "Manual"}
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                style={s.balanceVisibility}
                onPress={()=>setAccountBalanceHidden(account.id,!hiddenAccountBalanceIds.includes(account.id))}
                accessibilityRole="button"
                accessibilityLabel={`${hiddenAccountBalanceIds.includes(account.id)?"Show":"Hide"} ${account.name} balance`}
                accessibilityHint="Changes visibility of this account balance on Home and Accounts."
              >
                <Text
                  style={[
                    s.amount,
                    {
                      color:
                        account.balance<0
                          ? colors.red
                          : colors.text
                    }
                  ]}
                  numberOfLines={1}
                >
                  {formatCurrency(account.balance,hideBalances||hiddenAccountBalanceIds.includes(account.id))}
                </Text>
                <View style={s.balanceVisibilityHint}>
                  <Ionicons name={hiddenAccountBalanceIds.includes(account.id)?"eye-outline":"eye-off-outline"} size={13} color={colors.secondary} />
                  <Text style={s.balanceVisibilityText}>{hiddenAccountBalanceIds.includes(account.id)?"Show balance":"Hide balance"}</Text>
                </View>
              </Pressable>
            </View>

            {/* ACTIONS */}
            <View style={s.actions}>
              {showingArchived ? (
                <Pressable
                  style={s.editButton}
                  onPress={() => {
                    if (!restoreAccount(account.id)) Alert.alert("Could not restore account", "Please try again.");
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Restore ${account.name} to active accounts`}
                >
                  <Ionicons name="refresh-outline" size={17} color={colors.primary} />
                  <Text style={s.editText}>Restore account</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    style={s.editButton}
                    onPress={()=>open(account)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${account.name}`}
                  >
                    <Ionicons name="create-outline" size={17} color={colors.primary} />
                    <Text style={s.editText}>Edit</Text>
                  </Pressable>

                  <Pressable
                    style={s.deleteButton}
                    onPress={()=>confirmDelete(account)}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${account.name}`}
                  >
                    <Ionicons name="trash-outline" size={17} color={colors.red} />
                    <Text style={s.deleteText}>Delete</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        ))}

        {/* EMPTY STATE */}
        {filtered.length===0&&(
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Ionicons
                name={
                  showingArchived
                    ? "archive-outline"
                    : accounts.length===0
                    ? "wallet-outline"
                    : "search-outline"
                }
                size={30}
                color={colors.primary}
              />
            </View>

            <Text style={s.emptyTitle}>
              {showingArchived
                ? "No archived accounts"
                : accounts.length===0
                ? "No accounts yet"
                : "No accounts found"}
            </Text>

            <Text style={s.emptyText}>
              {showingArchived
                ? "Accounts you archive will appear here, with their transaction history kept safe."
                : accounts.length===0
                ? "Add your first bank, cash, card, wallet or investment account."
                : "Try another search or clear your filters."}
            </Text>

            {!showingArchived&&accounts.length===0&&(
              <View style={s.emptyActionsGroup}>
                <Pressable style={s.emptyButtonPrimary} onPress={()=>open()}>
                  <Ionicons
                    name="add-circle-outline"
                    size={17}
                    color={colors.onPrimary}
                  />
                  <Text style={s.emptyButtonPrimaryText}>
                    Add account
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {/* ADD / EDIT SHEET */}
      <Modal visible={show} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>

            <View style={s.sheetHeader}>
              <View>
                <Text style={s.sheetTitle}>
                  {edit
                    ? "Edit account"
                    : "Add account"}
                </Text>

                <Text style={s.sheetSub}>
                  {edit
                    ? "Update your account details."
                    : "Add a place where your money lives."}
                </Text>
              </View>

              <Pressable
                style={s.close}
                onPress={close}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={colors.secondary}
                />
              </Pressable>
            </View>

            <Text style={s.fieldLabel}>
              ACCOUNT NAME
            </Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Primary Savings"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <Text style={s.fieldLabel}>
              INSTITUTION
            </Text>

            <TextInput
              value={institution}
              onChangeText={setInstitution}
              placeholder="e.g. HDFC Bank"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <Text style={s.fieldLabel}>
              CURRENT BALANCE
            </Text>

            <TextInput
              value={balance}
              onChangeText={setBalance}
              keyboardType="decimal-pad"
              placeholder="₹ 0"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            {edit && Number.isFinite(Number(balance)) && Math.abs(Number(balance)-edit.balance)>=0.01 && (
              <View style={{
                flexDirection:"row",
                alignItems:"center",
                justifyContent:"space-between",
                gap:12,
                padding:12,
                marginTop:10,
                borderRadius:12,
                backgroundColor:colors.cardElevated,
                borderWidth:1,
                borderColor:colors.border
              }}>
                <View style={{flex:1}}>
                  <Text style={{fontSize:12,fontWeight:"700",color:colors.text}}>
                    Record missing {Number(balance) < edit.balance ? "expense" : "income"} ({formatCurrency(Math.abs(Number(balance)-edit.balance),false)})
                  </Text>
                  <Text style={{fontSize:11,color:colors.secondary,marginTop:2}}>
                    Logs the balance difference in Activity when a bank/UPI SMS didn’t arrive.
                  </Text>
                </View>
                <Switch
                  value={recordBalanceDiff}
                  onValueChange={setRecordBalanceDiff}
                  trackColor={{false:colors.border,true:colors.primary}}
                  accessibilityLabel="Record balance difference as missing transaction"
                />
              </View>
            )}

            <Text style={s.fieldLabel}>
              ACCOUNT TYPE
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {types.map(t=>(
                <Pressable
                  key={t}
                  onPress={()=>setType(t)}
                  style={[
                    s.typeChip,
                    type===t&&s.typeChipActive
                  ]}
                >
                  <Ionicons
                    name={iconFor(t) as any}
                    size={17}
                    color={
                      type===t
                        ? colors.primary
                        : colors.secondary
                    }
                  />

                  <Text
                    style={[
                      s.typeChipText,
                      type===t&&s.typeChipTextActive
                    ]}
                  >
                    {typeLabel(t)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={s.sheetActions}>
              <Pressable
                style={s.cancelButton}
                onPress={close}
              >
                <Text style={s.cancelText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={s.save}
                onPress={save}
              >
                <Ionicons
                  name="checkmark"
                  size={19}
                  color={colors.onPrimary}
                />

                <Text style={s.saveText}>
                  {edit
                    ? "Save changes"
                    : "Create account"}
                </Text>
              </Pressable>
            </View>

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
    maxWidth:800,
    width:"100%",
    alignSelf:"center"
  },

  head:{
    flexDirection:"row",
    justifyContent:"space-between",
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

  headerActions:{
    flexDirection:"row",
    alignItems:"center",
    gap:8
  },

  iconButton:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  syncHeaderBtn:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  add:{
    width:40,
    height:40,
    borderRadius:12,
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
    backgroundColor:colors.card,
    borderRadius:20,
    padding:18,
    flexDirection:"row",
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border,
    marginBottom:14
  },

  summaryIcon:{
    width:48,
    height:48,
    borderRadius:15,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:14
  },

  summaryLabel:{
    fontSize:10,
    fontWeight:"800",
    letterSpacing:1,
    color:colors.secondary
  },

  total:{
    fontSize:25,
    fontWeight:"900",
    marginTop:3
  },

  accountCount:{
    fontSize:12,
    color:colors.secondary,
    marginTop:2
  },

  searchBox:{
    height:52,
    backgroundColor:colors.card,
    borderRadius:15,
    borderWidth:1,
    borderColor:colors.border,
    paddingHorizontal:15,
    flexDirection:"row",
    alignItems:"center"
  },

  searchInput:{
    flex:1,
    height:"100%",
    marginLeft:10,
    fontSize:15,
    color:colors.text
  },

  filters:{
    paddingVertical:12,
    paddingRight:10
  },

  filterChip:{
    height:38,
    paddingHorizontal:14,
    borderRadius:20,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    marginRight:8,
    flexDirection:"row",
    alignItems:"center",
    gap:6
  },

  filterActive:{
    backgroundColor:colors.lightBlue,
    borderColor:colors.lightBlue
  },

  filterText:{
    fontSize:12,
    color:colors.secondary,
    fontWeight:"700"
  },

  filterTextActive:{
    color:colors.primary
  },

  resultRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginBottom:9
  },

  resultText:{
    fontSize:12,
    color:colors.secondary,
    fontWeight:"700"
  },

  clearText:{
    fontSize:12,
    color:colors.primary,
    fontWeight:"800"
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:16,
    marginBottom:10,
    borderWidth:1,
    borderColor:colors.border
  },

  cardTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  icon:{
    width:46,
    height:46,
    borderRadius:14,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontSize:15,
    fontWeight:"900",
    color:colors.text
  },

  meta:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  badges:{
    flexDirection:"row",
    marginTop:7,
    gap:6
  },

  badge:{
    backgroundColor:colors.background,
    paddingHorizontal:8,
    paddingVertical:4,
    borderRadius:8
  },

  badgeText:{
    fontSize:9,
    color:colors.secondary,
    fontWeight:"700"
  },

  amount:{
    fontSize:15,
    fontWeight:"900",
    marginLeft:8,
    textAlign:"right",
    flexShrink:0
  },

  balanceVisibility:{
    alignItems:"flex-end",
    minWidth:110,
    maxWidth:150,
    marginLeft:6
  },

  balanceVisibilityHint:{
    flexDirection:"row",
    alignItems:"center",
    gap:4,
    marginTop:4
  },

  balanceVisibilityText:{
    color:colors.secondary,
    fontSize:9,
    fontWeight:"700"
  },

  actions:{
    flexDirection:"row",
    borderTopWidth:1,
    borderTopColor:colors.border,
    marginTop:14,
    paddingTop:12,
    gap:9
  },

  editButton:{
    flex:1,
    height:40,
    borderRadius:11,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:6
  },

  editText:{
    color:colors.primary,
    fontSize:12,
    fontWeight:"800"
  },

  deleteButton:{
    flex:1,
    height:40,
    borderRadius:11,
    backgroundColor:colors.lightRed,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:6
  },

  deleteText:{
    color:colors.red,
    fontSize:12,
    fontWeight:"800"
  },

  empty:{
    backgroundColor:colors.card,
    borderRadius:20,
    padding:30,
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border,
    marginTop:5
  },

  emptyIcon:{
    width:64,
    height:64,
    borderRadius:20,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  emptyTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:15
  },

  emptyText:{
    fontSize:12,
    color:colors.secondary,
    textAlign:"center",
    lineHeight:19,
    marginTop:6,
    maxWidth:420
  },

  emptyActionsGroup: {
    width: "100%",
    maxWidth: 380,
    marginTop: 20,
    gap: 10,
    alignItems: "stretch",
  },
  emptyButtonPrimary: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonPrimaryText: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: "900",
  },
  emptyButtonSecondary: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyButtonSecondaryText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  emptyButtonGhost: {
    height: 42,
    borderRadius: 14,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyButtonGhostText: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "700",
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

  sheetHeader:{
    flexDirection:"row",
    alignItems:"flex-start",
    justifyContent:"space-between",
    marginBottom:7
  },

  sheetTitle:{
    fontSize:22,
    fontWeight:"900",
    color:colors.text
  },

  sheetSub:{
    fontSize:12,
    color:colors.secondary,
    marginTop:4
  },

  close:{
    width:38,
    height:38,
    borderRadius:12,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center"
  },

  fieldLabel:{
    fontSize:10,
    fontWeight:"800",
    color:colors.secondary,
    letterSpacing:.8,
    marginTop:12,
    marginBottom:5
  },

  input:{
    height:50,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    paddingHorizontal:15,
    fontSize:15,
    color:colors.text
  },

  typeChip:{
    paddingHorizontal:13,
    height:42,
    borderRadius:13,
    backgroundColor:colors.background,
    marginRight:8,
    marginTop:9,
    flexDirection:"row",
    alignItems:"center",
    gap:6,
    borderWidth:1,
    borderColor:colors.border
  },

  typeChipActive:{
    backgroundColor:colors.lightBlue,
    borderColor:colors.lightBlue
  },

  typeChipText:{
    fontSize:11,
    color:colors.secondary,
    fontWeight:"700"
  },

  typeChipTextActive:{
    color:colors.primary
  },

  sheetActions:{
    flexDirection:"row",
    gap:10,
    marginTop:18
  },

  cancelButton:{
    flex:1,
    height:52,
    borderRadius:14,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center"
  },

  cancelText:{
    color:colors.secondary,
    fontWeight:"800"
  },

  save:{
    flex:2,
    height:52,
    borderRadius:14,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:7
  },

  saveText:{
    color:colors.onPrimary,
    fontWeight:"900"
  }
});
