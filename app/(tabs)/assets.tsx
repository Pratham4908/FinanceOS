import {useMemo,useState} from "react";
import {
  Alert,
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
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {safeGoBack} from "@/lib/navigationBack";
import {colors, useTheme, ThemeColors} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {useFinanceStore} from "@/lib/store";
import {Asset,AssetType} from "@/lib/types";

const types:AssetType[]=[
  "financial",
  "property",
  "vehicle",
  "electronics",
  "gold",
  "digital",
  "other"
];

export default function Assets(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);

  const insets = useSafeAreaInsets();

  const {
    assets,
    addAsset,
    updateAsset,
    deleteAsset
  }=useFinanceStore();

  const [show,setShow]=useState(false);
  const [editing,setEditing]=useState<Asset|null>(null);

  const [name,setName]=useState("");
  const [type,setType]=useState<AssetType>("financial");
  const [purchaseValue,setPurchaseValue]=useState("");
  const [currentValue,setCurrentValue]=useState("");
  const [purchaseDate,setPurchaseDate]=useState("");

  const total=useMemo(
    ()=>assets.reduce(
      (sum,a)=>sum+a.currentValue,
      0
    ),
    [assets]
  );

  const totalPurchase=useMemo(
    ()=>assets.reduce(
      (sum,a)=>sum+a.purchaseValue,
      0
    ),
    [assets]
  );

  const totalGain=total-totalPurchase;

  const reset=()=>{
    setEditing(null);
    setName("");
    setType("financial");
    setPurchaseValue("");
    setCurrentValue("");
    setPurchaseDate("");
  };

  const openCreate=()=>{
    reset();
    setShow(true);
  };

  const openEdit=(asset:Asset)=>{

    setEditing(asset);
    setName(asset.name);
    setType(asset.type);
    setPurchaseValue(
      String(asset.purchaseValue)
    );
    setCurrentValue(
      String(asset.currentValue)
    );
    setPurchaseDate(
      asset.purchaseDate||""
    );

    setShow(true);
  };

  const close=()=>{
    setShow(false);
    reset();
  };

  const save=()=>{

    const purchase=Number(
      purchaseValue
    );

    const current=Number(
      currentValue
    );

    if(!name.trim()){
      Alert.alert(
        "Enter asset name"
      );
      return;
    }

    if(
      !Number.isFinite(purchase)||
      purchase<0
    ){
      Alert.alert(
        "Invalid purchase value",
        "Enter a valid purchase value."
      );
      return;
    }

    if(
      !Number.isFinite(current)||
      current<0
    ){
      Alert.alert(
        "Invalid current value",
        "Enter a valid current value."
      );
      return;
    }

    const data={
      name:name.trim(),
      type,
      purchaseValue:purchase,
      currentValue:current,
      purchaseDate:
        purchaseDate.trim()||
        undefined
    };

    if(editing){

      updateAsset(
        editing.id,
        data
      );

    }else{

      addAsset({
        id:`as_${Date.now()}`,
        ...data
      });

    }

    close();
  };

  const confirmDelete=(asset:Asset)=>{

    Alert.alert(
      "Delete asset?",
      asset.name,
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Delete",
          style:"destructive",
          onPress:()=>{
            deleteAsset(
              asset.id
            );
          }
        }
      ]
    );
  };

  return(
    <View style={s.screen}>

      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 80,
          },
        ]}
      >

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

          <View style={{flex:1, marginLeft: 12, marginRight: 8}}>

            <Text style={s.title} numberOfLines={1}>
              Assets
            </Text>

            <Text style={s.subtitle} numberOfLines={1}>
              Everything you own and track.
            </Text>

          </View>

          <Pressable
            style={s.add}
            onPress={openCreate}
          >
            <Ionicons
              name="add"
              size={22}
              color={colors.onPrimary}
            />
          </Pressable>

        </View>

        <View style={s.hero}>

          <Text style={s.label}>
            TOTAL TRACKED ASSETS
          </Text>

          <Text style={s.value}>
            {formatINR(total)}
          </Text>

          <View style={s.heroRow}>

            <Text style={s.heroMeta}>
              {assets.length} assets
            </Text>

            <Text
              style={[
                s.gain,
                {
                  color:
                    totalGain>=0
                      ? "#B8F5D5"
                      : "#FFD0D0"
                }
              ]}
            >
              {totalGain>=0
                ? "+"
                : ""}
              {formatINR(totalGain)}
            </Text>

          </View>

        </View>

        {assets.map(asset=>{

          const gain=
            asset.currentValue-
            asset.purchaseValue;

          return(
            <Pressable
              key={asset.id}
              style={s.card}
              onPress={()=>
                openEdit(asset)
              }
              onLongPress={()=>
                confirmDelete(asset)
              }
            >

              <View style={s.icon}>

                <Ionicons
                  name={
                    asset.type==="property"
                      ? "home-outline"
                      : asset.type==="vehicle"
                      ? "car-outline"
                      : asset.type==="gold"
                      ? "diamond-outline"
                      : asset.type==="electronics"
                      ? "laptop-outline"
                      : asset.type==="digital"
                      ? "globe-outline"
                      : asset.type==="financial"
                      ? "trending-up-outline"
                      : "cube-outline"
                  }
                  size={19}
                  color={colors.primary}
                />

              </View>

              <View style={{flex:1, marginRight: 8}}>

                <Text style={s.name} numberOfLines={1}>
                  {asset.name}
                </Text>

                <Text style={s.meta} numberOfLines={1}>
                  {asset.type.replace(
                    "_",
                    " "
                  )}
                </Text>

                <Text
                  style={[
                    s.gainSmall,
                    {
                      color:
                        gain>=0
                          ? colors.green
                          : colors.red
                    }
                  ]}
                  numberOfLines={1}
                >
                  {gain>=0
                    ? "+"
                    : ""}
                  {formatINR(gain)}
                </Text>

              </View>

              <View style={s.amountBox}>

                <Text style={s.amount} numberOfLines={1}>
                  {formatINR(
                    asset.currentValue
                  )}
                </Text>

                <Text style={s.purchase} numberOfLines={1}>
                  Bought{" "}
                  {formatINR(
                    asset.purchaseValue
                  )}
                </Text>

              </View>

              <Ionicons
                name="chevron-forward"
                size={17}
                color={colors.muted}
              />

            </Pressable>
          );

        })}

        {!assets.length&&(

          <View style={s.empty}>

            <Ionicons
              name="cube-outline"
              size={45}
              color={colors.muted}
            />

            <Text style={s.emptyTitle}>
              No assets yet
            </Text>

            <Text style={s.emptyText}>
              Add property, vehicles, gold,
              electronics and other assets.
            </Text>

            <Pressable
              style={s.emptyButton}
              onPress={openCreate}
            >
              <Text style={s.emptyButtonText}>
                Add asset
              </Text>
            </Pressable>

          </View>

        )}

      </ScrollView>

      <Modal visible={show} transparent animationType="slide" onRequestClose={close}>
        <View style={s.overlay}>

          <View style={s.sheet}>

            <View style={s.sheetHead}>

              <View>

                <Text style={s.sheetTitle}>
                  {editing
                    ? "Edit asset"
                    : "Add asset"}
                </Text>

                <Text style={s.sheetSub}>
                  Track the value of something you own.
                </Text>

              </View>

              <Pressable
                onPress={close}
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
              placeholder="Asset name"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <Text style={s.labelForm}>
              TYPE
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >

              {types.map(t=>(

                <Pressable
                  key={t}
                  onPress={()=>
                    setType(t)
                  }
                  style={[
                    s.chip,
                    type===t&&
                      s.chipActive
                  ]}
                >

                  <Text
                    style={[
                      s.chipText,
                      type===t&&
                        s.chipTextActive
                    ]}
                  >
                    {t.replace(
                      "_",
                      " "
                    )}
                  </Text>

                </Pressable>

              ))}

            </ScrollView>

            <TextInput
              value={purchaseValue}
              onChangeText={
                setPurchaseValue
              }
              keyboardType="decimal-pad"
              placeholder="Purchase value ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <TextInput
              value={currentValue}
              onChangeText={
                setCurrentValue
              }
              keyboardType="decimal-pad"
              placeholder="Current value ₹"
              placeholderTextColor={
                colors.muted
              }
              style={s.input}
            />

            <TextInput
              value={purchaseDate}
              onChangeText={
                setPurchaseDate
              }
              placeholder="Purchase date YYYY-MM-DD (optional)"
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
                  : "Add asset"}
              </Text>
            </Pressable>

            {editing&&(

              <Pressable
                style={s.deleteButton}
                onPress={()=>{
                  close();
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
                  Delete asset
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

  head:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginBottom:14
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

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  subtitle:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4
  },

  add:{
    width:40,
    height:40,
    borderRadius:12,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center"
  },

  hero:{
    backgroundColor:colors.card,
    borderRadius:22,
    padding:22,
    marginBottom:14,
    borderWidth:1,
    borderColor:colors.border
  },

  label:{
    fontSize:10,
    fontWeight:"800",
    letterSpacing:1,
    color:colors.secondary
  },

  value:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text,
    marginTop:6
  },

  heroRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginTop:6
  },

  heroMeta:{
    fontSize:11,
    color:colors.secondary
  },

  gain:{
    fontSize:12,
    fontWeight:"900"
  },

  card:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8,
    borderWidth:1,
    borderColor:colors.border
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
    fontWeight:"800",
    color:colors.text
  },

  meta:{
    fontSize:11,
    color:colors.secondary,
    marginTop:4,
    textTransform:"capitalize"
  },

  gainSmall:{
    fontSize:10,
    fontWeight:"800",
    marginTop:4
  },

  amountBox:{
    alignItems:"flex-end",
    marginRight:8,
    flexShrink:0
  },

  amount:{
    fontWeight:"800",
    color:colors.text,
    textAlign:"right",
    flexShrink:0
  },

  purchase:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3,
    textAlign:"right"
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
    bottom:95,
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
    borderRadius:20,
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
    textTransform:"capitalize"
  },

  chipTextActive:{
    color:colors.primary,
    fontWeight:"900"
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
  }

});
