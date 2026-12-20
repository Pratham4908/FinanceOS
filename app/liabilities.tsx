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
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors, useTheme, ThemeColors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {useFinanceStore} from "@/lib/store";
import {Liability} from "@/lib/types";
import {createId} from "@/lib/id";
import {showAlert,confirmAction} from "@/lib/dialog";

export default function Liabilities(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);

  const insets = useSafeAreaInsets();

  const {
    liabilities,
    accounts,
    hideBalances,
    addLiability,
    updateLiability,
    deleteLiability,
    payLiability
  }=useFinanceStore();
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const [showForm,setShowForm]=useState(false);
  const [editing,setEditing]=useState<Liability|null>(null);

  const [paymentFor,setPaymentFor]=useState<Liability|null>(null);

  const [name,setName]=useState("");
  const [original,setOriginal]=useState("");
  const [outstanding,setOutstanding]=useState("");

  const [paymentAmount,setPaymentAmount]=useState("");
  const [paymentAccount,setPaymentAccount]=useState("");

  const totalOriginal=useMemo(
    ()=>liabilities.reduce(
      (sum,l)=>sum+l.originalAmount,
      0
    ),
    [liabilities]
  );

  const totalOutstanding=useMemo(
    ()=>liabilities.reduce(
      (sum,l)=>sum+l.outstandingAmount,
      0
    ),
    [liabilities]
  );

  const totalPaid=
    totalOriginal-totalOutstanding;

  const resetForm=()=>{
    setEditing(null);
    setName("");
    setOriginal("");
    setOutstanding("");
  };

  const openCreate=()=>{
    resetForm();
    setShowForm(true);
  };

  const openEdit=(liability:Liability)=>{

    setEditing(liability);
    setName(liability.name);
    setOriginal(
      String(liability.originalAmount)
    );
    setOutstanding(
      String(liability.outstandingAmount)
    );

    setShowForm(true);
  };

  const closeForm=()=>{
    setShowForm(false);
    resetForm();
  };

  const save=()=>{

    const originalAmount=Number(original);
    const outstandingAmount=Number(outstanding);

    if(!name.trim()){
      showAlert(
        "Enter liability name"
      );
      return;
    }

    if(
      !Number.isFinite(originalAmount)||
      originalAmount<=0
    ){
      showAlert(
        "Invalid original amount"
      );
      return;
    }

    if(
      !Number.isFinite(outstandingAmount)||
      outstandingAmount<0||
      outstandingAmount>originalAmount
    ){
      showAlert(
        "Invalid outstanding amount",
        "Outstanding amount must be between ₹0 and the original amount."
      );
      return;
    }

    const data={
      name:name.trim(),
      originalAmount,
      outstandingAmount
    };

    if(editing){

      updateLiability(
        editing.id,
        data
      );

    }else{

      addLiability({
        id:createId(),
        ...data
      });

    }

    closeForm();
  };

  const confirmDelete=(liability:Liability)=>{

    void confirmAction({
      title:"Delete liability?",
      message:liability.name,
      confirmLabel:"Delete",
      destructive:true,
    }).then((confirmed)=>{
      if(!confirmed)return;
      deleteLiability(liability.id);
    });
  };

  const openPayment=(liability:Liability)=>{

    if(liability.outstandingAmount<=0){
      showAlert(
        "Already paid",
        "This liability has no outstanding balance."
      );
      return;
    }

    const usableAccount=
      accounts.find(
        a=>a.type!=="credit_card"&&a.balance>0
      );

    setPaymentFor(liability);
    setPaymentAmount("");
    setPaymentAccount(
      usableAccount?.id||
      accounts.find(
        a=>a.type!=="credit_card"
      )?.id||
      ""
    );
  };

  const closePayment=()=>{
    setPaymentFor(null);
    setPaymentAmount("");
    setPaymentAccount("");
  };

  const pay=()=>{

    if(!paymentFor)return;

    const value=Number(
      paymentAmount
    );

    if(
      !Number.isFinite(value)||
      value<=0
    ){
      showAlert(
        "Invalid payment",
        "Enter a payment amount greater than ₹0."
      );
      return;
    }

    if(
      value>
      paymentFor.outstandingAmount
    ){
      showAlert(
        "Payment too large",
        "Payment cannot exceed the outstanding balance."
      );
      return;
    }

    if(!paymentAccount){
      showAlert(
        "Select account",
        "Choose the account used to make this payment."
      );
      return;
    }

    const account=
      accounts.find(
        a=>a.id===paymentAccount
      );

    if(!account){
      showAlert(
        "Account unavailable"
      );
      return;
    }

    if(
      account.type!=="credit_card"&&
      account.balance<value
    ){
      showAlert(
        "Insufficient balance",
        "The selected account does not have enough balance."
      );
      return;
    }

    payLiability(
      paymentFor.id,
      paymentAccount,
      value
    );

    closePayment();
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
              Liabilities
            </Text>

            <Text style={s.sub}>
              Track debt and reduce it intentionally.
            </Text>

          </View>

          <Pressable
            style={s.add}
            onPress={openCreate}
            accessibilityRole="button"
            accessibilityLabel="Add liability"
          >
            <Ionicons
              name="add"
              size={24}
              color={colors.onPrimary}
            />
          </Pressable>

        </View>

        <View style={s.summary}>

          <View style={s.summaryCard}>

            <Text style={s.summaryLabel}>
              TOTAL DEBT
            </Text>

            <Text style={s.summaryValue}>
              {mask(
                totalOutstanding
              )}
            </Text>

          </View>

          <View style={s.summaryRow}>

            <View>

              <Text style={s.smallLabel}>
                ORIGINAL
              </Text>

              <Text style={s.smallValue}>
                {mask(
                  totalOriginal
                )}
              </Text>

            </View>

            <View>

              <Text style={s.smallLabel}>
                PAID
              </Text>

              <Text
                style={[
                  s.smallValue,
                  {color:colors.green}
                ]}
              >
                {mask(
                  Math.max(0,totalPaid)
                )}
              </Text>

            </View>

            <View>

              <Text style={s.smallLabel}>
                ACCOUNTS
              </Text>

              <Text style={s.smallValue}>
                {liabilities.length}
              </Text>

            </View>

          </View>

        </View>

        {liabilities.map(liability=>{

          const paid=
            Math.max(
              0,
              liability.originalAmount-
              liability.outstandingAmount
            );

          const percent=
            liability.originalAmount
              ? Math.min(
                  100,
                  paid/
                  liability.originalAmount*
                  100
                )
              : 0;

          return(

            <Pressable
              key={liability.id}
              style={s.card}
              onPress={()=>
                openEdit(liability)
              }
              onLongPress={()=>
                confirmDelete(
                  liability
                )
              }
            >

              <View style={s.cardTop}>

                <View style={s.icon}>

                  <Ionicons
                    name="card-outline"
                    size={20}
                    color={colors.red}
                  />

                </View>

                <View style={{flex:1}}>

                  <Text style={s.name}>
                    {liability.name}
                  </Text>

                  <Text style={s.meta}>
                    Original{" "}
                    {mask(
                      liability.originalAmount
                    )}
                  </Text>

                </View>

                <View style={s.amountBox}>

                  <Text style={s.amount}>
                    {mask(
                      liability.outstandingAmount
                    )}
                  </Text>

                  <Text style={s.outstanding}>
                    outstanding
                  </Text>

                </View>

              </View>

              <View style={s.track}>

                <View
                  style={[
                    s.progress,
                    {
                      width:`${percent}%`
                    }
                  ]}
                />

              </View>

              <View style={s.progressRow}>

                <Text style={s.progressText}>
                  {Math.round(percent)}% paid
                </Text>

                <Text style={s.progressText}>
                  {formatINR(paid)} paid
                </Text>

              </View>

              {liability.outstandingAmount>0&&(

                <Pressable
                  style={s.payButton}
                  onPress={()=>
                    openPayment(
                      liability
                    )
                  }
                >

                  <Ionicons
                    name="cash-outline"
                    size={17}
                    color={colors.primary}
                  />

                  <Text style={s.payText}>
                    Make payment
                  </Text>

                </Pressable>

              )}

            </Pressable>

          );

        })}

        {!liabilities.length&&(

          <View style={s.empty}>

            <Ionicons
              name="card-outline"
              size={45}
              color={colors.muted}
            />

            <Text style={s.emptyTitle}>
              No liabilities yet
            </Text>

            <Text style={s.emptyText}>
              Add loans, debt or other outstanding
              obligations to track them here.
            </Text>

            <Pressable
              style={s.emptyButton}
              onPress={openCreate}
            >

              <Text style={s.emptyButtonText}>
                Add liability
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
          color={colors.onPrimary}
        />

      </Pressable>

      {showForm&&(

        <Modal
            visible={showForm}
            transparent
            animationType="slide"
            onRequestClose={closeForm}
          >

            <View style={s.overlay}>

          <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={s.keyboard}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.sheetScroll}
              >
                <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>

                <Text style={s.sheetTitle}>
                  {editing
                    ? "Edit liability"
                    : "Add liability"}
                </Text>

                <Text style={s.sheetSub}>
                  Track the amount you still owe.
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

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Liability name"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <TextInput
              value={original}
              onChangeText={setOriginal}
              keyboardType="decimal-pad"
              placeholder="Original amount ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <TextInput
              value={outstanding}
              onChangeText={setOutstanding}
              keyboardType="decimal-pad"
              placeholder="Outstanding amount ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <Pressable
              style={s.save}
              onPress={save}
            >

              <Text style={s.saveText}>
                {editing
                  ? "Save changes"
                  : "Add liability"}
              </Text>

            </Pressable>

            {editing&&(

              <Pressable
                style={s.deleteButton}
                onPress={()=>{
                  closeForm();
                  confirmDelete(
                    editing
                  );
                }}
              >

                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.red}
                />

                <Text style={s.deleteText}>
                  Delete liability
                </Text>

              </Pressable>

            )}

          </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </Modal>

        )}

        <Modal
          visible={Boolean(paymentFor)}
          transparent
          animationType="slide"
          onRequestClose={closePayment}
        >

        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>

                <Text style={s.sheetTitle}>
                  Make payment
                </Text>

                <Text style={s.sheetSub}>
                  {paymentFor?.name || ""}
                  {" · "}
                  {formatINR(
                    paymentFor?.outstandingAmount || 0
                  )}{" "}
                  outstanding
                </Text>

              </View>

              <Pressable
                onPress={closePayment}
              >

                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />

              </Pressable>

            </View>

            <TextInput
              value={paymentAmount}
              onChangeText={
                setPaymentAmount
              }
              keyboardType="decimal-pad"
              placeholder="Payment amount ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <Text style={s.labelForm}>
              PAY FROM
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >

              {accounts
                .filter(
                  a=>a.type!=="credit_card"
                )
                .map(account=>(

                  <Pressable
                    key={account.id}
                    onPress={()=>
                      setPaymentAccount(
                        account.id
                      )
                    }
                    style={[
                      s.chip,
                      paymentAccount===
                        account.id&&
                        s.chipActive
                    ]}
                  >

                    <Text
                      style={[
                        s.chipText,
                        paymentAccount===
                          account.id&&
                          s.chipTextActive
                      ]}
                    >
                      {account.name}
                    </Text>

                    <Text
                      style={[
                        s.chipBalance,
                        paymentAccount===
                          account.id&&
                          s.chipTextActive
                      ]}
                    >
                      {formatINR(
                        account.balance
                      )}
                    </Text>

                  </Pressable>

                ))}

            </ScrollView>

            <Pressable
              style={s.save}
              onPress={pay}
            >

              <Text style={s.saveText}>
                Record payment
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
    backgroundColor:colors.heroBg,
    borderRadius:22,
    padding:20,
    marginBottom:14
  },

  summaryCard:{
    paddingBottom:14
  },

  summaryLabel:{
    fontSize:10,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.heroSubText
  },

  summaryValue:{
    fontSize:30,
    fontWeight:"900",
    color:colors.heroText,
    marginTop:5
  },

  summaryRow:{
    borderTopWidth:1,
    borderTopColor:"rgba(255,255,255,.16)",
    paddingTop:14,
    flexDirection:"row",
    justifyContent:"space-between"
  },

  smallLabel:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:.6,
    color:colors.heroSubText
  },

  smallValue:{
    fontSize:13,
    fontWeight:"800",
    color:colors.heroText,
    marginTop:3
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:16,
    marginBottom:9
  },

  cardTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  icon:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.lightRed,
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
    marginTop:4
  },

  amountBox:{
    alignItems:"flex-end"
  },

  amount:{
    fontWeight:"900",
    color:colors.red
  },

  outstanding:{
    fontSize:10,
    color:colors.secondary,
    marginTop:2
  },

  track:{
    height:8,
    backgroundColor:colors.lightBlue,
    borderRadius:8,
    overflow:"hidden",
    marginTop:15
  },

  progress:{
    height:"100%",
    backgroundColor:colors.primary,
    borderRadius:8
  },

  progressRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    marginTop:7
  },

  progressText:{
    fontSize:10,
    color:colors.secondary,
    fontWeight:"700"
  },

  payButton:{
    height:43,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    marginTop:13
  },

  payText:{
    color:colors.primary,
    fontWeight:"900",
    marginLeft:7
  },

  empty:{
    alignItems:"center",
    paddingVertical:65,
    paddingHorizontal:25
  },

  emptyTitle:{
    fontSize:20,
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
    height:45,
    paddingHorizontal:20,
    borderRadius:13,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:18
  },

  emptyButtonText:{
    color:colors.onPrimary,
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
    flex:1,
    backgroundColor:"rgba(23,32,51,.28)",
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

  labelForm:{
    fontSize:10,
    fontWeight:"900",
    color:colors.secondary,
    letterSpacing:.7,
    marginTop:15,
    marginBottom:5
  },

  chip:{
    paddingHorizontal:14,
    paddingVertical:10,
    borderRadius:16,
    backgroundColor:colors.background,
    marginRight:7,
    marginBottom:4
  },

  chipActive:{
    backgroundColor:colors.lightBlue
  },

  chipText:{
    fontSize:12,
    color:colors.secondary,
    fontWeight:"700"
  },

  chipTextActive:{
    color:colors.primary,
    fontWeight:"900"
  },

  chipBalance:{
    fontSize:9,
    color:colors.muted,
    marginTop:3
  },

  save:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:16
  },

  saveText:{
    color:colors.onPrimary,
    fontWeight:"900"
  },

  deleteButton:{
    height:48,
    borderRadius:14,
    borderWidth:1,
    borderColor:colors.lightRed,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    marginTop:10
  },

  deleteText:{
    color:colors.red,
    fontWeight:"900",
    marginLeft:7
  },

  keyboard: {
    flex: 1,
    justifyContent: "flex-end",
  },

  sheetScroll: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },

});
