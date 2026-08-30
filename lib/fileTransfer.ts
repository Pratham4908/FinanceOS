export async function pickTextFile(){
 try{
  const DocumentPicker=require("expo-document-picker");
  const result=await DocumentPicker.getDocumentAsync({type:["text/csv","application/json","text/plain"],copyToCacheDirectory:true});
  if(result.canceled)return null;
  const asset=result.assets?.[0]; if(!asset?.uri)return null;
  const response=await fetch(asset.uri); return await response.text();
 }catch{return null;}
}
export async function shareTextFile(filename:string,text:string,mime="text/plain"){
 try{
  const FileSystem=require("expo-file-system");
  const Sharing=require("expo-sharing");
  const uri=`${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(uri,text,{encoding:FileSystem.EncodingType.UTF8});
  if(await Sharing.isAvailableAsync()){await Sharing.shareAsync(uri,{mimeType:mime});return true;}
  return false;
 }catch{return false;}
}
