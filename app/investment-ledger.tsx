import {useMemo,useState} from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ThemeColors, useTheme} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {xirr} from "@/lib/xirr";
import {
  cashFlowForHolding,
  InvestmentTxn,
  replayHoldingTransactions,
} from "@/lib/investmentLedger";
import {useFinanceStore} from "@/lib/store";
import {createId} from "@/lib/id";
import {showAlert,confirmAction} from "@/lib/dialog";

const types:InvestmentTxn["type"][]=[
  "buy",
  "sell",
  "dividend",
  "fee"
];

export default function InvestmentLedger(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();

  const {
    holdings,
    investmentTransactions,
    hideBalances,
    updateHolding,
    addInvestmentTransaction,
    updateInvestmentTransaction,
    deleteInvestmentTransaction
  }=useFinanceStore();
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const [show,setShow]=useState(false);
  const [editing,setEditing]=useState<InvestmentTxn|null>(null);

  const [holdingId,setHoldingId]=useState(
    holdings[0]?.id||""
  );

  const [type,setType]=useState<
    InvestmentTxn["type"]
  >("buy");

  const [qty,setQty]=useState("");
  const [price,setPrice]=useState("");
  const [fees,setFees]=useState("0");
  const [note,setNote]=useState("");

  const reset=()=>{
    setEditing(null);
    setHoldingId(holdings[0]?.id||"");
    setType("buy");
    setQty("");
    setPrice("");
    setFees("0");
    setNote("");
    setShow(false);
  };

  const openCreate=()=>{
    setEditing(null);
    setHoldingId(holdings[0]?.id||"");
    setType("buy");
    setQty("");
    setPrice("");
    setFees("0");
    setNote("");
    setShow(true);
  };

  const openEdit=(t:InvestmentTxn)=>{
    setEditing(t);
    setHoldingId(t.holdingId);
    setType(t.type);
    setQty(String(t.quantity));
    setPrice(String(t.price));
    setFees(String(t.fees));
    setNote(t.note||"");
    setShow(true);
  };

  const recalculateHoldingFromLedger=(targetHoldingId:string,nextTxnsForHolding:InvestmentTxn[])=>{
    const latestHoldings=useFinanceStore.getState().holdings;
    const parent=latestHoldings.find(h=>h.id===targetHoldingId);
    if(!parent)return;
    const summary=replayHoldingTransactions(nextTxnsForHolding);
    updateHolding(parent.id,{
      quantity:summary.quantity,
      averageCost:summary.averageCost,
    });
  };

  const save=()=>{
    const q=Number(qty);
    const p=Number(price);
    const f=fees.trim()===""?0:Number(fees);
    const needsQty=type==="buy"||type==="sell";

    if(
      !holdingId||
      !Number.isFinite(q)||
      (needsQty?q<=0:q<0)||
      !Number.isFinite(p)||
      p<0||
      !Number.isFinite(f)||
      f<0
    ){
      showAlert(
        "Invalid investment event",
        "Enter valid holding, quantity, price and fees."
      );
      return;
    }

    const currentTxns=useFinanceStore.getState().investmentTransactions;

    if(editing){
      const updatedTxn:InvestmentTxn={
        ...editing,
        holdingId,
        type,
        quantity:q,
        price:p,
        fees:f,
        note:note.trim()||undefined
      };
      updateInvestmentTransaction(
        editing.id,
        {
          holdingId,
          type,
          quantity:q,
          price:p,
          fees:f,
          note:note.trim()||undefined
        }
      );
      if(editing.holdingId!==holdingId){
        recalculateHoldingFromLedger(
          editing.holdingId,
          currentTxns.filter(t=>t.id!==editing.id&&t.holdingId===editing.holdingId)
        );
      }
      recalculateHoldingFromLedger(
        holdingId,
        [...currentTxns.filter(t=>t.id!==editing.id&&t.holdingId===holdingId),updatedTxn]
      );
    }else{
      const createdTxn:InvestmentTxn={
        id:createId(),
        holdingId,
        date:new Date().toISOString(),
        type,
        quantity:q,
        price:p,
        fees:f,
        note:note.trim()||undefined
      };
      addInvestmentTransaction(createdTxn);
      recalculateHoldingFromLedger(
        holdingId,
        [...currentTxns.filter(t=>t.holdingId===holdingId),createdTxn]
      );
    }

    reset();
  };

  const confirmDelete=(t:InvestmentTxn)=>{
    void confirmAction({
      title:"Delete investment event?",
      message:`${t.type.toUpperCase()} · ${hideBalances?"••••••":formatINR(t.quantity*t.price)}`,
      confirmLabel:"Delete",
      destructive:true,
    }).then((confirmed)=>{
      if(!confirmed)return;
      const currentTxns=useFinanceStore.getState().investmentTransactions;
      deleteInvestmentTransaction(t.id);
      recalculateHoldingFromLedger(
        t.holdingId,
        currentTxns.filter(item=>item.id!==t.id&&item.holdingId===t.holdingId)
      );
    });
  };

  const grouped=useMemo(
    ()=>holdings.map(h=>({
      holding:h,
      transactions:
        investmentTransactions
          .filter(t=>t.holdingId===h.id)
          .slice()
          .sort(
            (a,b)=>
              +new Date(b.date)-
              +new Date(a.date)
          )
    })),
    [holdings,investmentTransactions]
  );

  return (
    <View style={s.screen}>

      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 60,
          },
        ]}
      >

        <View style={s.topNav}>
          <TouchableOpacity
            style={s.backBtn}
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
          <View style={s.headerIconSmall}>
            <Ionicons name="stats-chart-outline" size={20} color={colors.primary} />
          </View>
        </View>

        <View style={s.head}>
          <View>
            <Text style={s.title}>
              Investment Ledger
            </Text>

            <Text style={s.sub}>
              Track every investment event.
            </Text>
          </View>

          <Pressable
            style={s.add}
            onPress={openCreate}
            accessibilityRole="button"
            accessibilityLabel="Add investment event"
          >
            <Ionicons
              name="add"
              size={24}
              color={colors.onPrimary}
            />
          </Pressable>
        </View>

        {grouped.map(({holding,transactions})=>{

          const rate=xirr(
            cashFlowForHolding(
              transactions,
              holding.quantity,
              holding.currentPrice
            )
          );

          return (
            <View
              style={s.section}
              key={holding.id}
            >

              <View style={s.holdingHeader}>

                <View style={s.icon}>
                  <Ionicons
                    name="trending-up-outline"
                    size={19}
                    color={colors.primary}
                  />
                </View>

                <View style={{flex:1}}>
                  <Text style={s.name}>
                    {holding.symbol}
                  </Text>

                  <Text style={s.meta}>
                    {holding.name} ·{" "}
                    {transactions.length} events
                  </Text>
                </View>

                <View style={s.summary}>
                  <Text style={s.amount}>
                    {mask(
                      holding.quantity*
                      holding.currentPrice
                    )}
                  </Text>

                  <Text style={s.rate}>
                    {rate==null
                      ?"XIRR —"
                      :`XIRR ${(rate*100).toFixed(2)}%`}
                  </Text>
                </View>

              </View>

              {transactions.length===0?(
                <View style={s.empty}>
                  <Text style={s.emptyText}>
                    No investment events yet.
                  </Text>
                </View>
              ):(
                transactions.map(t=>(
                  <Pressable
                    key={t.id}
                    style={s.event}
                    onPress={()=>openEdit(t)}
                    onLongPress={()=>confirmDelete(t)}
                  >

                    <View style={s.eventIcon}>
                      <Ionicons
                        name={
                          t.type==="buy"
                            ?"arrow-down-circle-outline"
                            :t.type==="sell"
                            ?"arrow-up-circle-outline"
                            :t.type==="dividend"
                            ?"cash-outline"
                            :"receipt-outline"
                        }
                        size={18}
                        color={
                          t.type==="buy"
                            ?colors.red
                            :colors.primary
                        }
                      />
                    </View>

                    <View style={{flex:1}}>
                      <View style={s.eventRow}>
                        <Text style={s.eventType}>
                          {t.type.toUpperCase()}
                        </Text>

                        <Text style={s.eventValue}>
                          {mask(
                            t.quantity*t.price
                          )}
                        </Text>
                      </View>

                      <Text style={s.meta}>
                        {new Date(
                          t.date
                        ).toLocaleDateString("en-IN")}
                        {" · "}
                        Qty {t.quantity}
                        {" · "}
                        Price {mask(t.price)}
                      </Text>

                      {t.fees>0&&(
                        <Text style={s.meta}>
                          Fees {mask(t.fees)}
                        </Text>
                      )}

                      {t.note&&(
                        <Text style={s.note}>
                          {t.note}
                        </Text>
                      )}
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.muted}
                    />

                  </Pressable>
                ))
              )}

            </View>
          );
        })}

        {!holdings.length&&(
          <View style={s.emptyCard}>
            <Ionicons
              name="trending-up-outline"
              size={34}
              color={colors.primary}
            />

            <Text style={s.emptyTitle}>
              No holdings yet
            </Text>

            <Text style={s.meta}>
              Add a holding from Investments
              before recording ledger events.
            </Text>
          </View>
        )}

      </ScrollView>

      <Modal visible={show} transparent animationType="slide" onRequestClose={reset}>
        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.row}>
              <Text style={s.sheetTitle}>
                {editing
                  ?"Edit investment event"
                  :"Investment event"}
              </Text>

              <Pressable onPress={reset}>
                <Ionicons
                  name="close"
                  size={24}
                  color={colors.secondary}
                />
              </Pressable>
            </View>

            <Text style={s.fieldLabel}>
              Holding
            </Text>

            <ScrollView horizontal>
              {holdings.map(h=>(
                <Pressable
                  key={h.id}
                  onPress={()=>setHoldingId(h.id)}
                  style={[
                    s.chip,
                    holdingId===h.id&&s.active
                  ]}
                >
                  <Text
                    style={[
                      s.chipText,
                      holdingId===h.id&&
                      s.activeText
                    ]}
                  >
                    {h.symbol}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={s.fieldLabel}>
              Event type
            </Text>

            <ScrollView horizontal>
              {types.map(t=>(
                <Pressable
                  key={t}
                  onPress={()=>setType(t)}
                  style={[
                    s.chip,
                    type===t&&s.active
                  ]}
                >
                  <Text
                    style={[
                      s.chipText,
                      type===t&&s.activeText
                    ]}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <TextInput
              value={qty}
              onChangeText={setQty}
              keyboardType="decimal-pad"
              placeholder="Quantity"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              placeholder="Price / dividend per unit ₹"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={fees}
              onChangeText={setFees}
              keyboardType="decimal-pad"
              placeholder="Fees ₹"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note (optional)"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <Pressable
              style={s.save}
              onPress={save}
            >
              <Text style={s.saveText}>
                {editing
                  ?"Save changes"
                  :"Record event"}
              </Text>
            </Pressable>

            {editing&&(
              <Pressable
                style={s.deleteButton}
                onPress={()=>
                  confirmDelete(editing)
                }
              >
                <Text style={s.deleteText}>
                  Delete event
                </Text>
              </Pressable>
            )}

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

  topNav:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:16,
  },

  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
  },

  headerIconSmall:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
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
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center"
  },

  section:{
    marginBottom:15
  },

  holdingHeader:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:15,
    flexDirection:"row",
    alignItems:"center"
  },

  icon:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontWeight:"900",
    color:colors.text
  },

  meta:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  summary:{
    alignItems:"flex-end"
  },

  amount:{
    fontWeight:"900",
    color:colors.text
  },

  rate:{
    fontSize:11,
    fontWeight:"800",
    color:colors.primary,
    marginTop:3
  },

  event:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    padding:13,
    marginTop:6,
    flexDirection:"row",
    alignItems:"center"
  },

  eventIcon:{
    width:34,
    height:34,
    borderRadius:10,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:10
  },

  eventRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center"
  },

  eventType:{
    fontSize:11,
    fontWeight:"900",
    color:colors.text
  },

  eventValue:{
    fontSize:12,
    fontWeight:"800",
    color:colors.text,
    marginLeft:10
  },

  note:{
    fontSize:11,
    color:colors.secondary,
    marginTop:4
  },

  empty:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    padding:15,
    borderRadius:14,
    marginTop:6
  },

  emptyText:{
    fontSize:12,
    color:colors.secondary
  },

  emptyCard:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:20,
    padding:25,
    alignItems:"center",
    marginTop:10
  },

  emptyTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:10
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(23,32,51,.55)",
    justifyContent:"flex-end"
  },

  sheet:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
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

  fieldLabel:{
    fontSize:11,
    fontWeight:"800",
    color:colors.secondary,
    marginTop:14,
    marginBottom:2
  },

  input:{
    height:50,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    paddingHorizontal:15,
    fontSize:14,
    color:colors.text,
    marginTop:10
  },

  chip:{
    paddingHorizontal:14,
    paddingVertical:10,
    borderRadius:20,
    backgroundColor:colors.background,
    marginRight:7,
    marginTop:7
  },

  active:{
    backgroundColor:colors.lightBlue
  },

  chipText:{
    fontSize:12,
    color:colors.secondary
  },

  activeText:{
    color:colors.primary,
    fontWeight:"800"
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

  deleteButton:{
    height:50,
    borderRadius:15,
    backgroundColor:colors.lightRed,
    alignItems:"center",
    justifyContent:"center",
    marginTop:10
  },

  deleteText:{
    color:colors.red,
    fontWeight:"900"
  }

});
