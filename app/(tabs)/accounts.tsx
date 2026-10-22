import {useMemo,useState} from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Text,
  TextInput,
  View, RefreshControl} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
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

type Filter="all"|AccountType;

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
  const {
    accounts,
    addAccount,
    updateAccount,
    deleteAccount,
    refreshAccounts,
    triggerFullFinancialSync,
    isAutoSyncing,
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

  const totalBalance=useMemo(
    ()=>accounts.reduce((sum,a)=>sum+a.balance,0),
    [accounts]
  );

  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();

    return accounts.filter(a=>{
      const matchesType=
        filter==="all" || a.type===filter;

      const matchesSearch=
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        typeLabel(a.type).toLowerCase().includes(q);

      return matchesType && matchesSearch;
    });
  },[accounts,search,filter]);

  const open=(account?:Account)=>{
    console.log("ACCOUNTS OPEN CALLED", {
      accountId: account?.id || null,
      accountName: account?.name || null,
    });

    setEdit(account||null);
    setName(account?.name||"");
    setInstitution(account?.institution||"");
    setBalance(account?String(account.balance):"");
    setType(account?.type||"bank");

    console.log("ACCOUNTS SETTING SHOW TRUE");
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
      updateAccount(edit.id,{
        name:name.trim(),
        institution:institution.trim()||"Personal",
        balance:parsed,
        type
      });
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
          onPress:()=>deleteAccount(account.id)
        }
      ]
    );
  };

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
          {router.canGoBack() && (
            <TouchableOpacity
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
            </TouchableOpacity>
          )}
          <View style={{flex:1, marginLeft: router.canGoBack() ? 12 : 0}}>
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
                    "Accounts Synced",
                    `Synced ${res.accountsSynced} bank accounts and cards.\n\nTransactions reconciled and live balances updated.`
                  );
                } catch (err: any) {
                  Alert.alert("Sync Error", err?.message || "Failed to sync accounts.");
                }
              }}
              disabled={isAutoSyncing}
              accessibilityRole="button"
              accessibilityLabel="Sync All Accounts"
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
                console.log("ADD ACCOUNT TOUCHABLE PRESS");
                open();
              }}
              accessibilityRole="button"
              accessibilityLabel="Add account"
            >
              <Ionicons
                name="add"
                size={25}
                color="#fff"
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
              {formatINR(totalBalance)}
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

              <View style={{flex:1}}>
                <Text style={s.name}>
                  {account.name}
                </Text>

                <Text style={s.meta}>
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
                      {account.connected
                        ? "Connected"
                        : "Manual"}
                    </Text>
                  </View>
                </View>
              </View>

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
              >
                {formatINR(account.balance)}
              </Text>
            </View>

            {/* ACTIONS */}
            <View style={s.actions}>
              <Pressable
                style={s.editButton}
                onPress={()=>open(account)}
              >
                <Ionicons
                  name="create-outline"
                  size={17}
                  color={colors.primary}
                />
                <Text style={s.editText}>
                  Edit
                </Text>
              </Pressable>

              <Pressable
                style={s.deleteButton}
                onPress={()=>confirmDelete(account)}
              >
                <Ionicons
                  name="trash-outline"
                  size={17}
                  color={colors.red}
                />
                <Text style={s.deleteText}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        ))}

        {/* EMPTY STATE */}
        {filtered.length===0&&(
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Ionicons
                name={
                  accounts.length===0
                    ? "wallet-outline"
                    : "search-outline"
                }
                size={30}
                color={colors.primary}
              />
            </View>

            <Text style={s.emptyTitle}>
              {accounts.length===0
                ? "No accounts yet"
                : "No accounts found"}
            </Text>

            <Text style={s.emptyText}>
              {accounts.length===0
                ? "Add your first bank, cash, card, wallet or investment account."
                : "Try another search or clear your filters."}
            </Text>

            {accounts.length===0&&(
              <View style={s.emptyActionsGroup}>
                <Pressable
                  style={s.emptyButtonPrimary}
                  onPress={()=>router.push("/connections")}
                >
                  <Ionicons
                    name="link"
                    size={17}
                    color="#fff"
                  />
                  <Text style={s.emptyButtonPrimaryText}>
                    Link via RBI Account Aggregator
                  </Text>
                </Pressable>

                <Pressable
                  style={s.emptyButtonSecondary}
                  onPress={()=>router.push("/pan-verification")}
                >
                  <Ionicons
                    name="finger-print"
                    size={17}
                    color={colors.primary}
                  />
                  <Text style={s.emptyButtonSecondaryText}>
                    Verify PAN Card (Auto-Sync)
                  </Text>
                </Pressable>

                <Pressable
                  style={s.emptyButtonGhost}
                  onPress={()=>open()}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={17}
                    color={colors.secondary}
                  />
                  <Text style={s.emptyButtonGhostText}>
                    Add Account Manually
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {/* ADD / EDIT SHEET */}
      {show&&(
        <View style={s.overlay}>
          <View style={s.sheet}>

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
                  color="#fff"
                />

                <Text style={s.saveText}>
                  {edit
                    ? "Save changes"
                    : "Create account"}
                </Text>
              </Pressable>
            </View>

          </View>
        </View>
      )}
    </View>
  );
}

const s=StyleSheet.create({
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
    gap:10
  },

  iconButton:{
    width:46,
    height:46,
    borderRadius:16,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  syncHeaderBtn:{
    width:46,
    height:46,
    borderRadius:16,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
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
    marginLeft:10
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
    color: "#fff",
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
    position:"absolute",
    left:0,
    right:0,
    top:0,
    bottom:0,
    backgroundColor:"rgba(23,32,51,.35)",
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
    color:"#fff",
    fontWeight:"900"
  }
});
