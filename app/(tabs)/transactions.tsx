import {useMemo,useState} from "react";
import {
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View, RefreshControl} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {colors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {useFinanceStore} from "@/lib/store";
import {Transaction} from "@/lib/types";

const expenseCategories=[
  "Food","Shopping","Transport","Bills","Education",
  "Entertainment","Healthcare","Rent","Subscriptions",
  "Travel","Other"
];

const incomeCategories=[
  "Salary","Freelance","Business","Interest",
  "Dividend","Refund","Gift","Other"
];

const paymentMethods=[
  "UPI","Debit Card","Credit Card","Cash",
  "Bank Transfer","Net Banking","Other"
];

type FilterType="all"|"income"|"expense"|"transfer";

export default function Transactions(){

  const {
    transactions,
    accounts,
    addIncome,
    addExpense,
    addTransfer,
    updateTransaction,
    deleteTransaction,
    refreshTransactions
  }=useFinanceStore();

  const [showForm,setShowForm]=useState(false);
  const [saving,setSaving]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
  const [showDetails,setShowDetails]=useState(false);
  const [refreshing,setRefreshing]=useState(false);

  const [editing,setEditing]=useState<Transaction|null>(null);
  const [selected,setSelected]=useState<Transaction|null>(null);

  const [search,setSearch]=useState("");
  const [filterType,setFilterType]=useState<FilterType>("all");
  const [accountFilter,setAccountFilter]=useState("all");
  const [categoryFilter,setCategoryFilter]=useState("all");
  const [sort,setSort]=useState<
    "newest"|"oldest"|"highest"|"lowest"
  >("newest");

  const [type,setType]=useState<
    "expense"|"income"|"transfer"
  >("expense");

  const [amount,setAmount]=useState("");
  const [category,setCategory]=useState("Food");
  const [merchant,setMerchant]=useState("");
  const [paymentMethod,setPaymentMethod]=useState("UPI");
  const [note,setNote]=useState("");
  const [accountId,setAccountId]=useState("");
  const [destinationAccountId,setDestinationAccountId]=useState("");
  const [date,setDate]=useState(
    new Date().toISOString()
  );

  const categories=type==="income"
    ? incomeCategories
    : expenseCategories;

  const allCategories=useMemo(
    ()=>Array.from(
      new Set(transactions.map(t=>t.category).filter(Boolean))
    ),
    [transactions]
  );

  const filtered=useMemo(()=>{

    const q=search.trim().toLowerCase();

    let result=transactions.filter(t=>{

      if(filterType!=="all"){

        if(
          filterType==="income" &&
          !(t.type==="income" || t.type==="refund")
        )return false;

        if(
          filterType==="expense" &&
          !(t.type==="expense" || t.type==="fee")
        )return false;

        if(
          filterType==="transfer" &&
          t.type!=="transfer"
        )return false;
      }

      if(
        accountFilter!=="all" &&
        t.accountId!==accountFilter
      ){
        return false;
      }

      if(
        categoryFilter!=="all" &&
        t.category!==categoryFilter
      ){
        return false;
      }

      if(q){

        const account=accounts.find(
          a=>a.id===t.accountId
        );

        const destination=accounts.find(
          a=>a.id===t.destinationAccountId
        );

        const values=[
          t.category,
          t.merchant,
          t.note,
          t.paymentMethod,
          t.type,
          account?.name,
          destination?.name
        ];

        if(
          !values
            .filter(Boolean)
            .some(x=>
              String(x)
                .toLowerCase()
                .includes(q)
            )
        ){
          return false;
        }
      }

      return true;
    });

    result=[...result].sort((a,b)=>{

      if(sort==="newest"){
        return +new Date(b.date)-+new Date(a.date);
      }

      if(sort==="oldest"){
        return +new Date(a.date)-+new Date(b.date);
      }

      if(sort==="highest"){
        return b.amount-a.amount;
      }

      return a.amount-b.amount;
    });

    return result;

  },[
    transactions,
    accounts,
    search,
    filterType,
    accountFilter,
    categoryFilter,
    sort
  ]);

  const summary=useMemo(()=>{

    let income=0;
    let expense=0;

    for(const t of filtered){

      if(t.type==="income" || t.type==="refund"){
        income+=t.amount;
      }

      if(t.type==="expense" || t.type==="fee"){
        expense+=t.amount;
      }
    }

    return {
      income,
      expense,
      count:filtered.length
    };

  },[filtered]);

  const resetForm=()=>{

    setType("expense");
    setAmount("");
    setCategory("Food");
    setMerchant("");
    setPaymentMethod("UPI");
    setNote("");
    setAccountId(accounts[0]?.id||"");
    setDestinationAccountId(accounts[1]?.id||"");
    setDate(new Date().toISOString());
    setEditing(null);
  };

  const openCreate=()=>{

    resetForm();

    setAccountId(accounts[0]?.id||"");
    setDestinationAccountId(accounts[1]?.id||"");

    setShowForm(true);
  };

  const openEdit=(transaction:Transaction)=>{

    setEditing(transaction);

    setType(
      transaction.type==="income"
        ? "income"
        : transaction.type==="transfer"
        ? "transfer"
        : "expense"
    );

    setAmount(String(transaction.amount));
    setCategory(transaction.category||"Other");
    setMerchant(transaction.merchant||"");
    setPaymentMethod(transaction.paymentMethod||"UPI");
    setNote(transaction.note||"");
    setAccountId(transaction.accountId);
    setDestinationAccountId(
      transaction.destinationAccountId||""
    );
    setDate(transaction.date);

    setShowDetails(false);
    setShowForm(true);
  };

  const changeType=(
    next:"expense"|"income"|"transfer"
  )=>{

    setType(next);

    if(next==="income"){
      setCategory("Salary");
    }else if(next==="expense"){
      setCategory("Food");
    }else{
      setCategory("Transfer");
    }
  };

  const save=async()=>{

    if(saving){
      console.log(
        "FINANCE UI SAVE BLOCKED: ALREADY SAVING"
      );
      return;
    }

    setSaving(true);

    try{

      console.log(
        "FINANCE UI SAVE ENTERED",
        {
          editingId:editing?.id||null,
          type,
          amount,
          accountId,
          destinationAccountId,
          category,
          merchant,
          paymentMethod
        }
      );

      // Always hide the keyboard before validation/save.
    // This prevents the Android keyboard from covering the
    // transaction submit control during automated or normal use.
    Keyboard.dismiss();

    const value=Number(amount);

    console.log(
      "FINANCE UI SAVE AFTER AMOUNT PARSE",
      {
        rawAmount:amount,
        value,
        hasAccountId:!!accountId
      }
    );

    if(!value || value<=0){

      Alert.alert(
        "Invalid amount",
        "Enter an amount greater than ₹0."
      );
      return;
    }

    if(!accountId){

      Alert.alert(
        "Select account",
        "Choose the account used for this transaction."
      );
      return;
    }

    if(
      type==="transfer" &&
      (
        !destinationAccountId ||
        destinationAccountId===accountId
      )
    ){
      Alert.alert(
        "Invalid transfer",
        "Choose a different destination account."
      );
      return;
    }

    const payload:Partial<Transaction>={
      accountId,
      amount:value,
      type,
      category:type==="transfer"
        ? "Transfer"
        : category,
      merchant:merchant.trim()||undefined,
      paymentMethod:
        type==="expense"
          ? paymentMethod
          : undefined,
      note:note.trim()||undefined,
      date
    };

    console.log(
      "FINANCE UI SAVE BEFORE STORE ACTION",
      {
        editingId:editing?.id||null,
        payload,
        action:
          editing
            ? "updateTransaction"
            : type==="transfer"
            ? "addTransfer"
            : type==="income"
            ? "addIncome"
            : "addExpense"
      }
    );

    if(editing){

      await updateTransaction(
        editing.id,
        payload
      );

    }else{

      if(type==="transfer"){

        await addTransfer(
          accountId,
          destinationAccountId,
          value,
          note.trim()||undefined
        );

      }else if(type==="income"){

        await addIncome(
          accountId,
          value,
          category,
          merchant.trim()||undefined
        );

      }else{

        await addExpense(
          accountId,
          value,
          category,
          merchant.trim()||undefined,
          paymentMethod
        );
      }
    }

    console.log(
      "FINANCE UI SAVE AFTER STORE ACTION"
    );

      setShowForm(false);
      resetForm();

    }finally{

      setSaving(false);

      console.log(
        "FINANCE UI SAVE FINISHED"
      );

    }
  };

  const confirmDelete=(transaction:Transaction)=>{

    Alert.alert(
      "Delete transaction?",
      `${transaction.category} · ${formatINR(transaction.amount)}`,
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Delete",
          style:"destructive",
          onPress:()=>{

            deleteTransaction(transaction.id);

            setSelected(null);
            setShowDetails(false);
          }
        }
      ]
    );
  };

  const openDetails=(transaction:Transaction)=>{

    setSelected(transaction);
    setShowDetails(true);
  };

  const refresh=async()=>{
    if(refreshing)return;

    setRefreshing(true);

    try{
      await refreshTransactions();
    }catch{
      Alert.alert(
        "Refresh failed",
        "Finance OS could not refresh your transactions."
      );
    }finally{
      setRefreshing(false);
    }
  };

  const clearFilters=()=>{

    setFilterType("all");
    setAccountFilter("all");
    setCategoryFilter("all");
    setSort("newest");
  };

  return(
    <View style={s.screen}>

      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
        />
      }>

        <View style={s.head}>

          <View style={{flex:1}}>
            <Text style={s.title}>
              Transactions
            </Text>

            <Text style={s.sub}>
              Every movement of your money.
            </Text>
          </View>

          


          <Pressable
            style={s.add}
            onPress={openCreate}
            accessibilityRole="button"
            accessibilityLabel="Add transaction"
            testID="transactions-add-header"
          >
            <Ionicons
              name="add"
              size={28}
              color="#fff"
            />
          </Pressable>

        </View>

        <View style={s.search}>

          <Ionicons
            name="search"
            size={20}
            color={colors.muted}
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search transactions"
            placeholderTextColor={colors.muted}
            style={s.searchInput}
          />

        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chips}
        >

          {[
            ["all","All"],
            ["income","Income"],
            ["expense","Expense"],
            ["transfer","Transfer"]
          ].map(([value,label])=>(
            <Pressable
              key={value}
              onPress={()=>
                setFilterType(value as FilterType)
              }
              style={[
                s.chip,
                filterType===value &&
                s.chipActive
              ]}
            >
              <Text
                style={[
                  s.chipText,
                  filterType===value &&
                  s.chipTextActive
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}

        </ScrollView>

        <View style={s.toolbar}>

          <Pressable
            style={s.filterButton}
            onPress={()=>setShowFilters(true)}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={colors.primary}
            />

            <Text style={s.filterText}>
              Filter
            </Text>
          </Pressable>

          <Text style={s.count}>
            {summary.count} transactions
          </Text>

        </View>

        <View style={s.summary}>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              INCOME
            </Text>

            <Text
              style={[
                s.summaryValue,
                {color:colors.green}
              ]}
            >
              {formatINR(summary.income)}
            </Text>
          </View>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              EXPENSE
            </Text>

            <Text
              style={[
                s.summaryValue,
                {color:colors.red}
              ]}
            >
              {formatINR(summary.expense)}
            </Text>
          </View>

        </View>

        {filtered.map(t=>{

          const income=
            t.type==="income" ||
            t.type==="refund";

          const transfer=
            t.type==="transfer";

          const account=
            accounts.find(
              a=>a.id===t.accountId
            );

          const destination=
            accounts.find(
              a=>a.id===t.destinationAccountId
            );

          return(
            <Pressable
              key={t.id}
              style={s.card}
              onPress={()=>openDetails(t)}
            >

              <View
                style={[
                  s.icon,
                  {
                    backgroundColor:
                      transfer
                        ? colors.lightBlue
                        : income
                        ? colors.lightGreen
                        : colors.lightRed
                  }
                ]}
              >

                <Ionicons
                  name={
                    transfer
                      ? "swap-horizontal"
                      : income
                      ? "arrow-down"
                      : "arrow-up"
                  }
                  size={20}
                  color={
                    transfer
                      ? colors.primary
                      : income
                      ? colors.green
                      : colors.red
                  }
                />

              </View>

              <View style={{flex:1}}>

                <Text style={s.name}>
                  {t.merchant ||
                    t.category ||
                    "Transaction"}
                </Text>

                <Text style={s.meta}>
                  {t.category || t.type}
                  {" · "}
                  {new Date(t.date)
                    .toLocaleDateString("en-IN")}
                </Text>

                <Text style={s.account}>
                  {account?.name||"Account"}

                  {transfer &&
                  destination
                    ? ` → ${destination.name}`
                    : ""}
                </Text>

              </View>

              <View style={s.amountBox}>

                <Text
                  style={[
                    s.amountText,
                    {
                      color:
                        income
                          ? colors.green
                          : transfer
                          ? colors.primary
                          : colors.secondary
                    }
                  ]}
                >
                  {income
                    ? "+"
                    : transfer
                    ? ""
                    : "-"}
                  {formatINR(t.amount)}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={colors.muted}
                />

              </View>

            </Pressable>
          );
        })}

        {!filtered.length &&(
          <View style={s.empty}>

            <Ionicons
              name="receipt-outline"
              size={44}
              color={colors.muted}
            />

            <Text style={s.emptyTitle}>
              No transactions found
            </Text>

            <Text style={s.emptyText}>
              Try changing your search or filters.
            </Text>

          </View>
        )}

      </ScrollView>

      <Pressable
        style={s.fab}
        onPress={openCreate}
        accessibilityRole="button"
        accessibilityLabel="Add transaction"
        testID="transactions-add-fab"
      >
        <Ionicons
          name="add"
          size={30}
          color="#fff"
        />
      </Pressable>

      {/* DETAILS */}

      <Modal
        visible={showDetails}
        transparent
        animationType="slide"
        onRequestClose={()=>{
          setShowDetails(false)
        }}
      >

        <View style={s.overlay}>

          <View style={s.sheet}>

            {selected&&(
              <>

                <View style={s.sheetHead}>

                  <View>
                    <Text style={s.sheetTitle}>
                      Transaction
                    </Text>

                    <Text style={s.sheetSub}>
                      {selected.category}
                    </Text>
                  </View>

                  <Pressable
                    onPress={()=>
                      setShowDetails(false)
                    }
                  >
                    <Ionicons
                      name="close"
                      size={26}
                      color={colors.secondary}
                    />
                  </Pressable>

                </View>

                <Text style={s.detailAmount}>
                  {selected.type==="income"
                    ? "+"
                    : selected.type==="expense"
                    ? "-"
                    : ""}
                  {formatINR(selected.amount)}
                </Text>

                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>
                    Type
                  </Text>

                  <Text style={s.detailValue}>
                    {selected.type}
                  </Text>
                </View>

                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>
                    Category
                  </Text>

                  <Text style={s.detailValue}>
                    {selected.category}
                  </Text>
                </View>

                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>
                    Account
                  </Text>

                  <Text style={s.detailValue}>
                    {
                      accounts.find(
                        a=>a.id===selected.accountId
                      )?.name||"—"
                    }
                  </Text>
                </View>

                {selected.destinationAccountId&&(
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>
                      Destination
                    </Text>

                    <Text style={s.detailValue}>
                      {
                        accounts.find(
                          a=>
                            a.id===
                            selected.destinationAccountId
                        )?.name||"—"
                      }
                    </Text>
                  </View>
                )}

                {selected.merchant&&(
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>
                      Merchant
                    </Text>

                    <Text style={s.detailValue}>
                      {selected.merchant}
                    </Text>
                  </View>
                )}

                {selected.paymentMethod&&(
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>
                      Payment
                    </Text>

                    <Text style={s.detailValue}>
                      {selected.paymentMethod}
                    </Text>
                  </View>
                )}

                {selected.note&&(
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>
                      Note
                    </Text>

                    <Text style={s.detailValue}>
                      {selected.note}
                    </Text>
                  </View>
                )}

                <View style={s.actions}>

                  <Pressable
                    style={s.editButton}
                    onPress={()=>
                      openEdit(selected)
                    }
                  >
                    <Ionicons
                      name="create-outline"
                      size={19}
                      color="#fff"
                    />

                    <Text style={s.buttonText}>
                      Edit
                    </Text>
                  </Pressable>

                  <Pressable
                    style={s.deleteButton}
                    onPress={()=>
                      confirmDelete(selected)
                    }
                  >
                    <Ionicons
                      name="trash-outline"
                      size={19}
                      color="#fff"
                    />

                    <Text style={s.buttonText}>
                      Delete
                    </Text>
                  </Pressable>

                </View>

              </>
            )}

          </View>

        </View>

      </Modal>

      {/* FILTERS */}

      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={()=>
          setShowFilters(false)
        }
      >

        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>
                <Text style={s.sheetTitle}>
                  Filter & Sort
                </Text>

                <Text style={s.sheetSub}>
                  Refine your transactions.
                </Text>
              </View>

              <Pressable
                onPress={()=>
                  setShowFilters(false)
                }
              >
                <Ionicons
                  name="close"
                  size={26}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <ScrollView>

              <Text style={s.label}>
                ACCOUNT
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >

                <Pressable
                  style={[
                    s.option,
                    accountFilter==="all" &&
                    s.optionActive
                  ]}
                  onPress={()=>
                    setAccountFilter("all")
                  }
                >
                  <Text>All accounts</Text>
                </Pressable>

                {accounts.map(a=>(
                  <Pressable
                    key={a.id}
                    style={[
                      s.option,
                      accountFilter===a.id &&
                      s.optionActive
                    ]}
                    onPress={()=>
                      setAccountFilter(a.id)
                    }
                  >
                    <Text>{a.name}</Text>
                  </Pressable>
                ))}

              </ScrollView>

              <Text style={s.label}>
                CATEGORY
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >

                <Pressable
                  style={[
                    s.option,
                    categoryFilter==="all" &&
                    s.optionActive
                  ]}
                  onPress={()=>
                    setCategoryFilter("all")
                  }
                >
                  <Text>All</Text>
                </Pressable>

                {allCategories.map(c=>(
                  <Pressable
                    key={c}
                    style={[
                      s.option,
                      categoryFilter===c &&
                      s.optionActive
                    ]}
                    onPress={()=>
                      setCategoryFilter(c)
                    }
                  >
                    <Text>{c}</Text>
                  </Pressable>
                ))}

              </ScrollView>

              <Text style={s.label}>
                SORT
              </Text>

              {[
                ["newest","Newest first"],
                ["oldest","Oldest first"],
                ["highest","Highest amount"],
                ["lowest","Lowest amount"]
              ].map(([value,label])=>(
                <Pressable
                  key={value}
                  style={s.sortRow}
                  onPress={()=>
                    setSort(
                      value as
                      "newest"|
                      "oldest"|
                      "highest"|
                      "lowest"
                    )
                  }
                >

                  <Ionicons
                    name={
                      sort===value
                        ? "radio-button-on"
                        : "radio-button-off"
                    }
                    size={20}
                    color={
                      sort===value
                        ? colors.primary
                        : colors.muted
                    }
                  />

                  <Text style={s.sortText}>
                    {label}
                  </Text>

                </Pressable>
              ))}

              <View style={s.filterActions}>

                <Pressable
                  style={s.resetButton}
                  onPress={clearFilters}
                >
                  <Text style={s.resetText}>
                    Reset
                  </Text>
                </Pressable>

                <Pressable
                  style={s.applyButton}
                  onPress={()=>
                    setShowFilters(false)
                  }
                >
                  <Text style={s.applyText}>
                    Apply
                  </Text>
                </Pressable>

              </View>

            </ScrollView>

          </View>

        </View>

      </Modal>

      {/* ADD / EDIT */}

      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        onRequestClose={()=>{
          setShowForm(false);
          resetForm();
        }}
      >

        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>
                <Text style={s.sheetTitle}>
                  {editing
                    ? "Edit transaction"
                    : "New transaction"}
                </Text>

                <Text style={s.sheetSub}>
                  Record money moving in or out.
                </Text>
              </View>

              <Pressable
                onPress={()=>{
                  console.log(
                    "FINANCE UI FORM CLOSE PRESSED"
                  );
                  setShowForm(false);
                  resetForm();
                }}
              >
                <Ionicons
                  name="close"
                  size={26}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <ScrollView
              style={{flex:1}}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >

              <Text style={s.label}>
                TYPE
              </Text>

              <View style={s.segment}>

                {(
                  ["expense","income","transfer"]
                ).map(x=>(
                  <Pressable
                    key={x}
                    onPress={()=>
                      changeType(
                        x as
                        "expense"|
                        "income"|
                        "transfer"
                      )
                    }
                    style={[
                      s.segmentButton,
                      type===x &&
                      s.segmentActive
                    ]}
                  >
                    <Text
                      style={[
                        s.segmentText,
                        type===x &&
                        s.segmentActiveText
                      ]}
                    >
                      {x==="expense"
                        ? "Expense"
                        : x==="income"
                        ? "Income"
                        : "Transfer"}
                    </Text>
                  </Pressable>
                ))}

              </View>

              <Text style={s.label}>
                AMOUNT
              </Text>

              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="Amount ₹"
                placeholderTextColor={colors.muted}
                style={s.input}
              
                testID="transaction-amount"
              />

              <Text style={s.label}>
                ACCOUNT
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >

                {accounts.map(a=>(
                  <Pressable
                    key={a.id}
                    style={[
                      s.option,
                      accountId===a.id &&
                      s.optionActive
                    ]}
                    onPress={()=>
                      setAccountId(a.id)
                    }
                  >
                    <Text>{a.name}</Text>
                  </Pressable>
                ))}

              </ScrollView>

              {type==="transfer"&&(
                <>
                  <Text style={s.label}>
                    DESTINATION
                  </Text>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >

                    {accounts
                      .filter(
                        a=>a.id!==accountId
                      )
                      .map(a=>(
                        <Pressable
                          key={a.id}
                          style={[
                            s.option,
                            destinationAccountId===
                              a.id &&
                            s.optionActive
                          ]}
                          onPress={()=>
                            setDestinationAccountId(
                              a.id
                            )
                          }
                        >
                          <Text>
                            {a.name}
                          </Text>
                        </Pressable>
                      ))}

                  </ScrollView>
                </>
              )}

              {type!=="transfer"&&(
                <>
                  <Text style={s.label}>
                    CATEGORY
                  </Text>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >

                    {categories.map(c=>(
                      <Pressable
                        key={c}
                        style={[
                          s.option,
                          category===c &&
                          s.optionActive
                        ]}
                        onPress={()=>
                          setCategory(c)
                        }
                      >
                        <Text>{c}</Text>
                      </Pressable>
                    ))}

                  </ScrollView>
                </>
              )}

              {type!=="transfer"&&(
                <>

                  <Text style={s.label}>
                    MERCHANT
                  </Text>

                  <TextInput
                    value={merchant}
                    onChangeText={setMerchant}
                    placeholder="Merchant / source"
                    placeholderTextColor={colors.muted}
                    style={s.input}
                  />

                </>
              )}

              {type==="expense"&&(
                <>
                  <Text style={s.label}>
                    PAYMENT METHOD
                  </Text>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >

                    {paymentMethods.map(p=>(
                      <Pressable
                        key={p}
                        style={[
                          s.option,
                          paymentMethod===p &&
                          s.optionActive
                        ]}
                        onPress={()=>
                          setPaymentMethod(p)
                        }
                      >
                        <Text>{p}</Text>
                      </Pressable>
                    ))}

                  </ScrollView>
                </>
              )}

              <Text style={s.label}>
                NOTE
              </Text>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Optional note"
                placeholderTextColor={colors.muted}
                style={[
                  s.input,
                  {height:90,textAlignVertical:"top"}
                ]}
                multiline
              />

            </ScrollView>

            <View style={s.saveFooter}>
              <Pressable
                style={s.save}
                onPress={save}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel={
                  editing
                    ? "Save changes"
                    : "Add transaction"
                }
                testID="transaction-save"
              >
                <Text style={s.saveText}>
                  {saving
                    ? "Saving..."
                    : editing
                    ? "Save changes"
                    : "Add transaction"}
                </Text>
              </Pressable>
            </View>

          </View>

        </View>

      </Modal>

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
    paddingTop:58,
    paddingBottom:110
  },

  head:{
    flexDirection:"row",
    alignItems:"center",
    gap:8,
    marginBottom:18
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

  add:{
    width:48,
    height:48,
    borderRadius:16,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center"
  },

  iconButton:{
    width:46,
    height:46,
    borderRadius:15,
    backgroundColor:"#fff",
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  search:{
    height:50,
    backgroundColor:"#fff",
    borderRadius:15,
    paddingHorizontal:14,
    flexDirection:"row",
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  searchInput:{
    flex:1,
    marginLeft:9,
    color:colors.text,
    fontSize:14
  },

  chips:{
    gap:8,
    paddingVertical:14
  },

  chip:{
    paddingHorizontal:15,
    paddingVertical:9,
    borderRadius:20,
    backgroundColor:"#fff",
    borderWidth:1,
    borderColor:colors.border
  },

  chipActive:{
    backgroundColor:colors.primary,
    borderColor:colors.primary
  },

  chipText:{
    color:colors.secondary,
    fontWeight:"700"
  },

  chipTextActive:{
    color:"#fff"
  },

  toolbar:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:12
  },

  filterButton:{
    flexDirection:"row",
    alignItems:"center",
    gap:7,
    backgroundColor:colors.lightBlue,
    paddingHorizontal:13,
    paddingVertical:9,
    borderRadius:12
  },

  filterText:{
    color:colors.primary,
    fontWeight:"800"
  },

  count:{
    color:colors.secondary,
    fontSize:12,
    fontWeight:"700"
  },

  summary:{
    flexDirection:"row",
    gap:10,
    marginBottom:12
  },

  summaryCard:{
    flex:1,
    backgroundColor:"#fff",
    borderRadius:15,
    padding:14,
    borderWidth:1,
    borderColor:colors.border
  },

  summaryLabel:{
    fontSize:10,
    fontWeight:"900",
    color:colors.muted
  },

  summaryValue:{
    marginTop:5,
    fontSize:16,
    fontWeight:"900"
  },

  card:{
    backgroundColor:"#fff",
    borderRadius:17,
    padding:14,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:9,
    borderWidth:1,
    borderColor:colors.border
  },

  icon:{
    width:42,
    height:42,
    borderRadius:13,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontSize:14,
    fontWeight:"800",
    color:colors.text
  },

  meta:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  account:{
    fontSize:11,
    color:colors.muted,
    marginTop:3
  },

  amountBox:{
    alignItems:"flex-end",
    gap:5
  },

  amountText:{
    fontSize:14,
    fontWeight:"900"
  },

  empty:{
    alignItems:"center",
    justifyContent:"center",
    paddingVertical:70
  },

  emptyTitle:{
    fontSize:16,
    fontWeight:"900",
    color:colors.text,
    marginTop:12
  },

  emptyText:{
    color:colors.secondary,
    marginTop:5,
    fontSize:12
  },

  fab:{
    position:"absolute",
    right:22,
    bottom:92,
    width:60,
    height:60,
    borderRadius:20,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    elevation:8
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(0,0,0,.42)",
    justifyContent:"flex-end"
  },

  sheet:{
    backgroundColor:colors.background,
    borderTopLeftRadius:26,
    borderTopRightRadius:26,
    padding:20,
    height:"88%",
    maxHeight:"88%",
    flexDirection:"column"
  },

  sheetHead:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginBottom:20
  },

  sheetTitle:{
    fontSize:21,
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
    color:colors.muted,
    marginTop:16,
    marginBottom:8
  },

  segment:{
    flexDirection:"row",
    backgroundColor:"#fff",
    borderRadius:13,
    padding:4,
    borderWidth:1,
    borderColor:colors.border
  },

  segmentButton:{
    flex:1,
    paddingVertical:10,
    alignItems:"center",
    borderRadius:10
  },

  segmentActive:{
    backgroundColor:colors.primary
  },

  segmentText:{
    color:colors.secondary,
    fontWeight:"800"
  },

  segmentActiveText:{
    color:"#fff"
  },

  input:{
    backgroundColor:"#fff",
    borderRadius:13,
    borderWidth:1,
    borderColor:colors.border,
    paddingHorizontal:14,
    paddingVertical:13,
    color:colors.text,
    fontSize:14
  },

  option:{
    backgroundColor:"#fff",
    paddingHorizontal:13,
    paddingVertical:10,
    borderRadius:12,
    borderWidth:1,
    borderColor:colors.border,
    marginRight:8
  },

  optionActive:{
    backgroundColor:colors.lightBlue,
    borderColor:colors.primary
  },

  saveFooter:{
    paddingTop:8,
    paddingBottom:18,
    paddingHorizontal:0,
    backgroundColor:"#fff"
  },

  save:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:4,
    marginBottom:4
  },

  saveText:{
    color:"#fff",
    fontWeight:"900",
    fontSize:15
  },

  detailAmount:{
    fontSize:34,
    fontWeight:"900",
    color:colors.text,
    textAlign:"center",
    marginBottom:20
  },

  detailRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    paddingVertical:12,
    borderBottomWidth:1,
    borderBottomColor:colors.border
  },

  detailLabel:{
    color:colors.secondary,
    fontSize:13
  },

  detailValue:{
    color:colors.text,
    fontSize:13,
    fontWeight:"800",
    maxWidth:"60%",
    textAlign:"right"
  },

  actions:{
    flexDirection:"row",
    gap:10,
    marginTop:22,
    marginBottom:10
  },

  editButton:{
    flex:1,
    height:50,
    borderRadius:14,
    backgroundColor:colors.primary,
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"center",
    gap:7
  },

  deleteButton:{
    flex:1,
    height:50,
    borderRadius:14,
    backgroundColor:colors.red,
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"center",
    gap:7
  },

  buttonText:{
    color:"#fff",
    fontWeight:"900"
  },

  sortRow:{
    flexDirection:"row",
    alignItems:"center",
    paddingVertical:12,
    gap:10
  },

  sortText:{
    color:colors.text,
    fontSize:14,
    fontWeight:"700"
  },

  filterActions:{
    flexDirection:"row",
    gap:10,
    marginTop:20,
    marginBottom:10
  },

  resetButton:{
    flex:1,
    height:50,
    borderRadius:14,
    backgroundColor:"#fff",
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  resetText:{
    color:colors.secondary,
    fontWeight:"900"
  },

  applyButton:{
    flex:1,
    height:50,
    borderRadius:14,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center"
  },

  applyText:{
    color:"#fff",
    fontWeight:"900"
  }
});
