import {useMemo,useState} from "react";
import {
  KeyboardAvoidingView,
  Linking,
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
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ThemeColors, useTheme} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {createId} from "@/lib/id";
import {showAlert,confirmAction} from "@/lib/dialog";
import {
  DocumentCategory,
  FinanceDocument,
  documentCategories,
  documentCategoryLabel,
  matchesDocument
} from "@/lib/documents";
import {useFinanceStore} from "@/lib/store";

export default function Documents(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();

  const {
    documents,
    addDocument,
    deleteDocument
  }=useFinanceStore();

  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<DocumentCategory|"all">("all");
  const [show,setShow]=useState(false);
  const [selected,setSelected]=useState<FinanceDocument|null>(null);

  const [name,setName]=useState("");
  const [docCategory,setDocCategory]=useState<DocumentCategory>("receipt");
  const [amount,setAmount]=useState("");
  const [date,setDate]=useState("");
  const [notes,setNotes]=useState("");
  const [file,setFile]=useState<DocumentPicker.DocumentPickerAsset|null>(null);

  const filtered=useMemo(
    ()=>documents.filter(d=>
      (category==="all"||d.category===category)&&
      matchesDocument(d,query)
    ),
    [documents,category,query]
  );

  const pickFile=async()=>{

    try{

      const result=await DocumentPicker.getDocumentAsync({
        type:"*/*",
        copyToCacheDirectory:true,
        multiple:false
      });

      if(result.canceled)return;

      const selectedFile=result.assets?.[0];

      if(!selectedFile)return;

      const maxFileSizeBytes = 25 * 1024 * 1024;
      const fileExt = (selectedFile.name || "").split(".").pop()?.toLowerCase() || "";
      const forbiddenExt = new Set(["html", "htm", "svg", "js", "mjs", "exe", "apk", "bat", "sh", "cmd", "msi"]);
      const mime = (selectedFile.mimeType || "").toLowerCase();
      if (typeof selectedFile.size === "number" && selectedFile.size > maxFileSizeBytes) {
        showAlert("File Too Large", "Please choose a document smaller than 25 MB.");
        return;
      }
      if (forbiddenExt.has(fileExt) || mime.includes("svg") || mime.includes("html") || mime.includes("javascript")) {
        showAlert("Unsupported File Type", "Upload a PDF, image, CSV, spreadsheet, or text receipt.");
        return;
      }

      setFile(selectedFile);

      if(!name.trim()){
        setName(
          selectedFile.name.replace(/\.[^/.]+$/,"")
        );
      }

    }catch(e:any){

      showAlert(
        "Unable to select file",
        e?.message||"The file picker could not be opened."
      );

    }
  };

  const reset=()=>{
    setName("");
    setAmount("");
    setDate("");
    setNotes("");
    setDocCategory("receipt");
    setFile(null);
    setShow(false);
  };

  const save=async()=>{

    if(!file){
      showAlert(
        "Select a file",
        "Choose a document before saving."
      );
      return;
    }

    if(!name.trim()){
      showAlert(
        "Enter a name",
        "Give this document a name."
      );
      return;
    }

    const parsedAmount=
      amount.trim()?
      Number(amount):
      undefined;

    if(
      parsedAmount!==undefined&&
      (!Number.isFinite(parsedAmount)||parsedAmount<0)
    ){
      showAlert(
        "Invalid amount",
        "Enter a valid amount."
      );
      return;
    }

    const docId=createId();
    let storedUri=file.uri;
    if(Platform.OS!=="web"&&FileSystem.documentDirectory&&file.uri){
      try{
        const vaultDir=`${FileSystem.documentDirectory}vault/`;
        await FileSystem.makeDirectoryAsync(vaultDir,{intermediates:true});
        const safeFile=(file.name||"document").replace(/[^a-zA-Z0-9._-]/g,"_");
        const destUri=`${vaultDir}${docId}_${safeFile}`;
        await FileSystem.copyAsync({from:file.uri,to:destUri});
        storedUri=destUri;
      }catch{
        // Keep original URI if FileSystem copy is unsupported on this device
      }
    }

    const document:FinanceDocument={
      id:docId,
      name:name.trim(),
      category:docCategory,
      fileName:file.name,
      fileUri:storedUri,
      mimeType:file.mimeType,
      size:file.size,
      amount:parsedAmount,
      documentDate:date.trim()||undefined,
      notes:notes.trim()||undefined,
      createdAt:new Date().toISOString()
    };

    addDocument(document);
    reset();

    showAlert(
      "Document saved",
      `${document.name} has been added to your vault.`
    );
  };

  const openDocument=async(d:FinanceDocument)=>{

    try{

      if(!d.fileUri){
        showAlert(
          "File unavailable",
          "This document does not have a local file."
        );
        return;
      }

      if (!/^(?:file:|content:|https:)/i.test(d.fileUri)) {
        showAlert(
          "Blocked URI",
          "This document points to an unsupported file location."
        );
        return;
      }

      if(Platform.OS==="web"){
        await Linking.openURL(d.fileUri);
        return;
      }

      if(Platform.OS==="ios"){
        if(await Sharing.isAvailableAsync()){
          await Sharing.shareAsync(d.fileUri,{mimeType:d.mimeType,dialogTitle:d.name});
        }else{
          await Linking.openURL(d.fileUri);
        }
        return;
      }

      const uri=d.fileUri.startsWith("file://")
        ? await FileSystem.getContentUriAsync(d.fileUri)
        : d.fileUri;

      await IntentLauncher.startActivityAsync(
        "android.intent.action.VIEW",
        {
          data:uri,
          type:d.mimeType||"*/*",
          flags:1
        }
      );

    }catch(e:any){

      showAlert(
        "Unable to open document",
        e?.message||
        "No compatible app was found to open this file."
      );

    }
  };

  const shareDocument=async(d:FinanceDocument)=>{

    try{

      if(Platform.OS==="web"){
        await Linking.openURL(d.fileUri);
        return;
      }

      const available=await Sharing.isAvailableAsync();

      if(!available){
        showAlert(
          "Sharing unavailable",
          "This device does not support file sharing."
        );
        return;
      }

      await Sharing.shareAsync(
        d.fileUri,
        {
          mimeType:d.mimeType,
          dialogTitle:d.name
        }
      );

    }catch(e:any){

      showAlert(
        "Unable to share document",
        e?.message||
        "The document could not be shared."
      );

    }
  };

  const remove=(d:FinanceDocument)=>{

    void confirmAction({
      title:"Delete document?",
      message:d.name,
      confirmLabel:"Delete",
      destructive:true,
    }).then((confirmed)=>{
      if(!confirmed)return;
      deleteDocument(d.id);

      if(selected?.id===d.id){
        setSelected(null);
      }
    });
  };

  return(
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
            <Ionicons name="document-text-outline" size={20} color={colors.primary} />
          </View>
        </View>

        <View style={s.header}>

          <View style={{flex:1}}>
            <Text style={s.title}>
              Documents
            </Text>

            <Text style={s.sub}>
              Your private financial document vault.
            </Text>
          </View>

          <Pressable
            style={s.add}
            onPress={()=>setShow(true)}
            accessibilityRole="button"
            accessibilityLabel="Add document"
          >
            <Ionicons
              name="add"
              size={24}
              color={colors.onPrimary}
            />
          </Pressable>

        </View>

        <View style={s.searchBox}>

          <Ionicons
            name="search-outline"
            size={19}
            color={colors.muted}
          />

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search documents"
            placeholderTextColor={colors.muted}
            style={s.search}
          />

        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filters}
        >

          <Pressable
            style={[
              s.filter,
              category==="all"&&s.filterActive
            ]}
            onPress={()=>setCategory("all")}
          >
            <Text
              style={[
                s.filterText,
                category==="all"&&s.filterTextActive
              ]}
            >
              All
            </Text>
          </Pressable>

          {documentCategories.map(c=>
            <Pressable
              key={c}
              style={[
                s.filter,
                category===c&&s.filterActive
              ]}
              onPress={()=>setCategory(c)}
            >
              <Text
                style={[
                  s.filterText,
                  category===c&&s.filterTextActive
                ]}
              >
                {documentCategoryLabel(c)}
              </Text>
            </Pressable>
          )}

        </ScrollView>

        <Text style={s.count}>
          {filtered.length} document{filtered.length===1?"":"s"}
        </Text>

        {filtered.map(d=>
          <Pressable
            key={d.id}
            style={s.card}
            onPress={()=>setSelected(d)}
            onLongPress={()=>remove(d)}
          >

            <View style={s.fileIcon}>
              <Ionicons
                name={
                  d.mimeType?.includes("pdf")
                    ?"document-text-outline"
                    :d.mimeType?.startsWith("image/")
                    ?"image-outline"
                    :"document-outline"
                }
                size={22}
                color={colors.primary}
              />
            </View>

            <View style={{flex:1}}>

              <Text
                style={s.name}
                numberOfLines={1}
              >
                {d.name}
              </Text>

              <Text style={s.meta}>
                {documentCategoryLabel(d.category)}
                {" · "}
                {d.fileName}
              </Text>

              {d.amount!==undefined&&
                <Text style={s.amount}>
                  {formatINR(d.amount)}
                </Text>
              }

            </View>

            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.muted}
            />

          </Pressable>
        )}

        {!filtered.length&&
          <View style={s.empty}>

            <View style={s.emptyIcon}>
              <Ionicons
                name="documents-outline"
                size={34}
                color={colors.primary}
              />
            </View>

            <Text style={s.emptyTitle}>
              No documents yet
            </Text>

            <Text style={s.emptyText}>
              Add receipts, invoices, statements,
              tax records and other financial files.
            </Text>

            <Pressable
              style={s.emptyButton}
              onPress={()=>setShow(true)}
            >
              <Ionicons
                name="add"
                size={18}
                color={colors.onPrimary}
              />
              <Text style={s.emptyButtonText}>
                Add document
              </Text>
            </Pressable>

          </View>
        }

      </ScrollView>

      <Modal
        visible={show}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={reset}
      >

        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >

          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>

            <View style={s.sheetHead}>

              <View>
                <Text style={s.sheetTitle}>
                  Add document
                </Text>

                <Text style={s.sheetSub}>
                  Store a financial file securely.
                </Text>
              </View>

              <Pressable onPress={reset}>
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.secondary}
                />
              </Pressable>

            </View>

            <Pressable
              style={s.filePicker}
              onPress={()=>void pickFile()}
            >

              <Ionicons
                name="cloud-upload-outline"
                size={24}
                color={colors.primary}
              />

              <View style={{flex:1}}>
                <Text style={s.fileTitle}>
                  {file?.name||"Choose a file"}
                </Text>

                <Text style={s.fileSub}>
                  {file
                    ?"File selected"
                    :"PDF, image or other document"}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.muted}
              />

            </Pressable>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Document name"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.categoryPicker}
            >

              {documentCategories.map(c=>
                <Pressable
                  key={c}
                  style={[
                    s.categoryChip,
                    docCategory===c&&s.categoryChipActive
                  ]}
                  onPress={()=>setDocCategory(c)}
                >
                  <Text
                    style={[
                      s.categoryText,
                      docCategory===c&&s.categoryTextActive
                    ]}
                  >
                    {documentCategoryLabel(c)}
                  </Text>
                </Pressable>
              )}

            </ScrollView>

            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="Amount ₹ (optional)"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="Document date (optional)"
              placeholderTextColor={colors.muted}
              style={s.input}
            />

            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={colors.muted}
              multiline
              style={[
                s.input,
                s.notesInput
              ]}
            />

            <Pressable
              style={s.save}
              onPress={save}
            >
              <Ionicons
                name="checkmark"
                size={18}
                color={colors.onPrimary}
              />

              <Text style={s.saveText}>
                Save document
              </Text>
            </Pressable>

          </View>

        </KeyboardAvoidingView>

      </Modal>

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={()=>setSelected(null)}
      >

        <View style={s.overlay}>

          <View style={s.sheet}>

            {selected&&
              <>
                <View style={s.sheetHead}>

                  <View style={{flex:1}}>
                    <Text style={s.sheetTitle}>
                      {selected.name}
                    </Text>

                    <Text style={s.sheetSub}>
                      {selected.fileName}
                    </Text>
                  </View>

                  <Pressable
                    onPress={()=>setSelected(null)}
                  >
                    <Ionicons
                      name="close"
                      size={25}
                      color={colors.secondary}
                    />
                  </Pressable>

                </View>

                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>
                    CATEGORY
                  </Text>

                  <Text style={s.detailValue}>
                    {documentCategoryLabel(
                      selected.category
                    )}
                  </Text>
                </View>

                {selected.amount!==undefined&&
                  <View style={s.detailRow}>

                    <Text style={s.detailLabel}>
                      AMOUNT
                    </Text>

                    <Text style={s.detailValue}>
                      {formatINR(selected.amount)}
                    </Text>

                  </View>
                }

                {selected.documentDate&&
                  <View style={s.detailRow}>

                    <Text style={s.detailLabel}>
                      DATE
                    </Text>

                    <Text style={s.detailValue}>
                      {selected.documentDate}
                    </Text>

                  </View>
                }

                {selected.notes&&
                  <View style={s.notesBox}>

                    <Text style={s.detailLabel}>
                      NOTES
                    </Text>

                    <Text style={s.notesText}>
                      {selected.notes}
                    </Text>

                  </View>
                }

                <Pressable
                  style={s.save}
                  onPress={()=>{
                    void openDocument(selected);
                  }}
                >
                  <Ionicons
                    name="open-outline"
                    size={18}
                    color={colors.onPrimary}
                  />

                  <Text style={s.saveText}>
                    Open file
                  </Text>
                </Pressable>

                <Pressable
                  style={s.share}
                  onPress={()=>{
                    void shareDocument(selected);
                  }}
                >
                  <Ionicons
                    name="share-outline"
                    size={18}
                    color={colors.primary}
                  />

                  <Text style={s.shareText}>
                    Share file
                  </Text>
                </Pressable>

                <Pressable
                  style={s.delete}
                  onPress={()=>{
                    remove(selected);
                  }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.red}
                  />

                  <Text style={s.deleteText}>
                    Delete document
                  </Text>
                </Pressable>

              </>
            }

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

  header:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between"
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

  searchBox:{
    height:50,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:15,
    paddingHorizontal:14,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:10
  },

  search:{
    flex:1,
    marginLeft:9,
    color:colors.text,
    fontSize:14
  },

  filters:{
    gap:7,
    paddingBottom:10
  },

  filter:{
    paddingHorizontal:13,
    paddingVertical:8,
    borderRadius:20,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border
  },

  filterActive:{
    backgroundColor:colors.primary,
    borderColor:colors.primary
  },

  filterText:{
    fontSize:11,
    fontWeight:"800",
    color:colors.secondary
  },

  filterTextActive:{
    color:colors.onPrimary
  },

  count:{
    fontSize:11,
    color:colors.muted,
    marginBottom:8
  },

  card:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:17,
    padding:14,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8
  },

  fileIcon:{
    width:44,
    height:44,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontSize:14,
    fontWeight:"900",
    color:colors.text
  },

  meta:{
    fontSize:10,
    color:colors.secondary,
    marginTop:4
  },

  amount:{
    fontSize:12,
    fontWeight:"900",
    color:colors.primary,
    marginTop:5
  },

  empty:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:25,
    alignItems:"center",
    marginTop:8
  },

  emptyIcon:{
    width:66,
    height:66,
    borderRadius:20,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  emptyTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:12
  },

  emptyText:{
    textAlign:"center",
    color:colors.secondary,
    lineHeight:18,
    fontSize:12,
    marginTop:6
  },

  emptyButton:{
    height:45,
    paddingHorizontal:18,
    borderRadius:13,
    backgroundColor:colors.primary,
    flexDirection:"row",
    alignItems:"center",
    gap:7,
    marginTop:15
  },

  emptyButtonText:{
    color:colors.onPrimary,
    fontWeight:"900"
  },

  overlay:{
    flex:1,
    backgroundColor:"rgba(23,32,51,.28)",
    justifyContent:"flex-end"
  },

  sheet:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderTopLeftRadius:26,
    borderTopRightRadius:26,
    padding:20,
    paddingBottom:35,
    maxHeight:"90%"
  },

  sheetHead:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    marginBottom:12
  },

  sheetTitle:{
    fontSize:22,
    fontWeight:"900",
    color:colors.text
  },

  sheetSub:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  filePicker:{
    minHeight:64,
    borderRadius:15,
    borderWidth:1,
    borderColor:colors.border,
    paddingHorizontal:14,
    flexDirection:"row",
    alignItems:"center",
    gap:11,
    marginBottom:10
  },

  fileTitle:{
    fontSize:13,
    fontWeight:"800",
    color:colors.text
  },

  fileSub:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  input:{
    height:50,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:14,
    paddingHorizontal:14,
    color:colors.text,
    fontSize:14,
    marginTop:9
  },

  notesInput:{
    height:75,
    paddingTop:12,
    textAlignVertical:"top"
  },

  categoryPicker:{
    gap:7,
    paddingVertical:9
  },

  categoryChip:{
    paddingHorizontal:12,
    paddingVertical:8,
    borderRadius:18,
    backgroundColor:colors.background,
    borderWidth:1,
    borderColor:colors.border
  },

  categoryChipActive:{
    backgroundColor:colors.primary,
    borderColor:colors.primary
  },

  categoryText:{
    fontSize:10,
    fontWeight:"800",
    color:colors.secondary
  },

  categoryTextActive:{
    color:colors.onPrimary
  },

  save:{
    height:50,
    borderRadius:14,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:7,
    marginTop:14
  },

  saveText:{
    color:colors.onPrimary,
    fontWeight:"900"
  },

  share:{
    height:50,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:7,
    marginTop:9
  },

  shareText:{
    color:colors.primary,
    fontWeight:"900"
  },

  detailRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    paddingVertical:11,
    borderBottomWidth:1,
    borderBottomColor:colors.border
  },

  detailLabel:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.secondary
  },

  detailValue:{
    fontSize:13,
    fontWeight:"800",
    color:colors.text,
    maxWidth:"65%",
    textAlign:"right"
  },

  notesBox:{
    backgroundColor:colors.background,
    borderRadius:14,
    padding:13,
    marginTop:11
  },

  notesText:{
    fontSize:12,
    color:colors.text,
    lineHeight:18,
    marginTop:6
  },

  delete:{
    height:48,
    borderRadius:14,
    backgroundColor:colors.lightRed,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:7,
    marginTop:9
  },

  deleteText:{
    color:colors.red,
    fontWeight:"900"
  }

});
