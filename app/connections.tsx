import {useCallback,useEffect,useState} from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors} from "@/constants/theme";
import {
  canRevoke,
  ConsentConnection
} from "@/lib/consent";
import {
  loadConnections,
  updateConnection,
  addConnection
} from "@/lib/connectionStore";
import {
  getAvailableProviders,
  listProviders,
  ProviderDescriptor
} from "@/lib/providerRegistry";
import {
  importProviderData
} from "@/lib/providerImport";

export default function Connections(){

  const insets = useSafeAreaInsets();

  const [items,setItems]=
    useState<ConsentConnection[]>([]);

  const [providers,setProviders]=
    useState<ProviderDescriptor[]>([]);

  const [loading,setLoading]=
    useState(true);

  const [busy,setBusy]=
    useState(false);

  const load=useCallback(async()=>{

    setLoading(true);

    try{
      const [
        connections
      ]=await Promise.all([
        loadConnections()
      ]);

      setItems(connections);
      setProviders(listProviders());

    }finally{

      setLoading(false);

    }

  },[]);

  useEffect(()=>{
    void load();
  },[load]);

  const availableProviders=
    getAvailableProviders();

  const connect=async(provider:ProviderDescriptor)=>{

    if(provider.availability!=="available"||!provider.connector){

      Alert.alert(
        "Provider not configured",
        "This provider is registered in Finance OS, but its approved OAuth/consent backend has not been configured yet."
      );

      return;
    }

    setBusy(true);

    try{

      const consent=
        await provider.connector.startConsent();

      const connection=
        await provider.connector.completeConsent(
          consent.redirectUrl,
          consent.state
        );

      const accounts=
        await provider.connector.listAccounts(
          connection.connectionId
        );

      const transactionGroups=
        await Promise.all(
          accounts.map(account=>
            provider.connector!.listTransactions(
              connection.connectionId,
              account.id
            )
          )
        );

      const transactions=
        transactionGroups.flat();

      const now=
        new Date().toISOString();

      const localConnection={
        id:`${provider.id}_${connection.connectionId}`,
        provider:provider.name,
        institution:
          accounts[0]?.institution||
          "Financial Provider",
        status:"connected" as const,
        createdAt:now,
        lastSyncedAt:now
      };

      const savedConnections=
        await addConnection(
          localConnection
        );

      setItems(savedConnections);

      const result=
        await importProviderData(
          localConnection.id,
          accounts,
          transactions
        );

      Alert.alert(
        "Connection successful",
        `${accounts.length} account(s) and ${result.transactionsImported} transaction(s) imported.`
      );

    }catch(error){

      Alert.alert(
        "Connection failed",
        error instanceof Error
          ?error.message
          :"The provider connection could not be completed."
      );

    }finally{

      setBusy(false);

    }
  };

  const resync=async(connection:ConsentConnection)=>{

    const provider=
      listProviders().find(
        x=>x.name===connection.provider
      );

    if(provider?.availability!=="available"||!provider.connector){

      Alert.alert(
        "Provider unavailable",
        "The provider for this connection is not currently configured."
      );

      return;
    }

    if(connection.status!=="connected"){

      Alert.alert(
        "Connection inactive",
        "Reconnect this provider before synchronizing."
      );

      return;
    }

    setBusy(true);

    try{

      const providerConnectionId=
        connection.id.includes("_")
          ?connection.id.slice(
              connection.id.indexOf("_")+1
            )
          :connection.id;

      const accounts=
        await provider.connector.listAccounts(
          providerConnectionId
        );

      const transactionGroups=
        await Promise.all(
          accounts.map(account=>
            provider.connector!.listTransactions(
              providerConnectionId,
              account.id
            )
          )
        );

      const transactions=
        transactionGroups.flat();

      const result=
        await importProviderData(
          connection.id,
          accounts,
          transactions
        );

      const updated=
        await updateConnection(
          connection.id,
          {
            lastSyncedAt:
              new Date().toISOString()
          }
        );

      setItems(updated);

      Alert.alert(
        "Sync complete",
        `${result.transactionsImported} new transaction(s) imported. ${result.transactionsSkipped} duplicate(s) skipped.`
      );

    }catch(error){

      Alert.alert(
        "Sync failed",
        error instanceof Error
          ?error.message
          :"The connection could not be synchronized."
      );

    }finally{

      setBusy(false);

    }
  };

  const revoke=async(id:string)=>{

    Alert.alert(
      "Revoke connection?",
      "Future provider synchronization will be disabled for this connection.",
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Revoke",
          style:"destructive",
          onPress:async()=>{

            try{

              const next=
                await updateConnection(
                  id,
                  {status:"revoked"}
                );

              setItems(next);

            }catch{

              Alert.alert(
                "Revoke failed",
                "The connection status could not be updated."
              );

            }

          }
        }
      ]
    );

  };

  return(
    <ScrollView
      style={s.v}
      contentContainerStyle={[
        s.c,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
    >
      <View style={s.topNavRow}>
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
          <Ionicons name="link-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.t}>
        Connections
      </Text>

      <Text style={s.sub}>
        Secure, consent-based connections to supported
        financial-data providers.
      </Text>

      <View style={s.securityCard}>

        <Ionicons
          name="shield-checkmark-outline"
          size={22}
          color={colors.primary}
        />

        <View style={{flex:1}}>

          <Text style={s.securityTitle}>
            Credential protection
          </Text>

          <Text style={s.securityText}>
            Finance OS never asks for bank passwords,
            UPI PINs, OTPs or CVVs.
          </Text>

        </View>

      </View>

      {/* Manual SMS parsing tool */}
      <Pressable
        style={s.panBanner}
        onPress={() => router.push("/sms-tracker")}
      >
        <View style={s.panBannerIcon}>
          <Ionicons name="chatbubbles" size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={s.panBannerTitle}>SMS Transaction Parser</Text>
            <View style={s.panNewBadge}>
              <Text style={s.panNewBadgeText}>MANUAL</Text>
            </View>
          </View>
          <Text style={s.panBannerDesc}>
            Parse pasted messages and import them to a selected local account
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </Pressable>

      <Text style={s.section}>
        PROVIDERS
      </Text>

      {loading&&(

        <View style={s.loading}>

          <ActivityIndicator
            color={colors.primary}
          />

          <Text style={s.loadingText}>
            Loading providers…
          </Text>

        </View>

      )}

      {!loading&&providers.map(provider=>{

        const available=
          availableProviders.some(
            x=>x.id===provider.id
          );

        return(

          <View
            style={s.provider}
            key={provider.id}
          >

            <View style={s.providerIcon}>

              <Ionicons
                name="business-outline"
                size={21}
                color={colors.primary}
              />

            </View>

            <View style={{flex:1}}>

              <Text style={s.name}>
                {provider.name}
              </Text>

              <Text style={s.description}>
                {provider.description}
              </Text>

              <Text
                style={[
                  s.availability,
                  {
                    color:
                      available
                        ?colors.primary
                        :"#D98A00"
                  }
                ]}
              >
                {available
                  ?"Available"
                  :"Not configured"}
              </Text>

            </View>

            <Pressable
              style={[
                s.connectButton,
                !available&&s.disabled
              ]}
              disabled={!available||busy}
              onPress={()=>
                void connect(provider)
              }
            >

              <Text style={s.connectText}>
                {available
                  ?"Connect"
                  :"Unavailable"}
              </Text>

            </Pressable>

          </View>

        );

      })}

      <Text style={s.section}>
        CONNECTIONS
      </Text>

      {!loading&&items.length===0&&(

        <View style={s.empty}>

          <Ionicons
            name="link-outline"
            size={32}
            color={colors.primary}
          />

          <Text style={s.emptyTitle}>
            No connections
          </Text>

          <Text style={s.emptyText}>
            Connect an available approved provider
            when its consent flow is configured.
          </Text>

        </View>

      )}

      {!loading&&items.map(connection=>(

        <View
          style={s.connection}
          key={connection.id}
        >

          <View style={s.providerIcon}>

            <Ionicons
              name="business-outline"
              size={20}
              color={colors.primary}
            />

          </View>

          <View style={{flex:1}}>

            <Text style={s.name}>
              {connection.institution}
            </Text>

            <Text style={s.meta}>
              {connection.provider} · {connection.status}
            </Text>

            <Text style={s.date}>
              Added{" "}
              {new Date(
                connection.createdAt
              ).toLocaleDateString()}
            </Text>

          </View>

          {connection.status==="connected"&&(

            <Pressable
              style={s.syncButton}
              disabled={busy}
              onPress={()=>
                void resync(connection)
              }
            >

              <Ionicons
                name="sync-outline"
                size={16}
                color={colors.primary}
              />

            </Pressable>

          )}

          {canRevoke(connection.status)&&(

            <Pressable
              style={s.revokeButton}
              disabled={busy}
              onPress={()=>
                void revoke(connection.id)
              }
            >

              <Text style={s.revoke}>
                Revoke
              </Text>

            </Pressable>

          )}

        </View>

      ))}

      <View style={s.note}>

        <Ionicons
          name="information-circle-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.noteText}>
          Real provider integrations require an approved
          consent/OAuth flow and secure server-side
          handling of provider credentials.
        </Text>

      </View>

    </ScrollView>
  );
}

const s=StyleSheet.create({

  v:{
    flex:1,
    backgroundColor:colors.background
  },

  c:{
    padding:20,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  topNavRow:{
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

  t:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text,
    marginTop:14
  },

  sub:{
    fontSize:13,
    lineHeight:18,
    color:colors.secondary,
    marginTop:4,
    marginBottom:15
  },

  securityCard:{
    backgroundColor:colors.lightBlue,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    gap:11
  },

  securityTitle:{
    fontWeight:"900",
    color:colors.text
  },

  securityText:{
    fontSize:11,
    lineHeight:16,
    color:colors.deepBlue,
    marginTop:3
  },

  section:{
    fontSize:10,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.secondary,
    marginTop:20,
    marginBottom:8
  },

  loading:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:20,
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  loadingText:{
    fontSize:11,
    color:colors.secondary,
    marginTop:7
  },

  provider:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8,
    borderWidth:1,
    borderColor:colors.border
  },

  providerIcon:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  name:{
    fontWeight:"800",
    color:colors.text
  },

  description:{
    fontSize:10,
    lineHeight:15,
    color:colors.secondary,
    marginTop:3
  },

  availability:{
    fontSize:10,
    fontWeight:"800",
    marginTop:4
  },

  connectButton:{
    paddingHorizontal:12,
    paddingVertical:9,
    borderRadius:11,
    backgroundColor:colors.primary
  },

  disabled:{
    backgroundColor:colors.surface
  },

  connectText:{
    fontSize:10,
    fontWeight:"900",
    color:"#fff"
  },

  empty:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:22,
    alignItems:"center",
    borderWidth:1,
    borderColor:colors.border
  },

  emptyTitle:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text,
    marginTop:8
  },

  emptyText:{
    fontSize:11,
    lineHeight:17,
    color:colors.secondary,
    textAlign:"center",
    marginTop:5
  },

  connection:{
    backgroundColor:colors.card,
    borderRadius:16,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8,
    borderWidth:1,
    borderColor:colors.border
  },

  meta:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  date:{
    fontSize:9,
    color:colors.muted,
    marginTop:3
  },

  syncButton:{
    width:34,
    height:34,
    borderRadius:10,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:4
  },

  revokeButton:{
    paddingHorizontal:8,
    paddingVertical:8
  },

  revoke:{
    fontWeight:"900",
    color:colors.red
  },

  note:{
    marginTop:14,
    padding:15,
    borderRadius:16,
    backgroundColor:colors.lightBlue,
    flexDirection:"row",
    gap:10
  },

  noteText:{
    flex:1,
    fontSize:11,
    lineHeight:16,
    color:colors.deepBlue
  },

  panBanner:{
    backgroundColor:colors.card,
    borderRadius:18,
    padding:16,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:20,
    borderWidth:1.5,
    borderColor:"rgba(56, 189, 248, 0.3)",
    shadowColor:colors.primary,
    shadowOffset:{width:0,height:3},
    shadowOpacity:0.15,
    shadowRadius:8,
    elevation:2
  },

  panBannerIcon:{
    width:46,
    height:46,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    borderWidth:1,
    borderColor:"rgba(56, 189, 248, 0.2)",
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  panBannerTitle:{
    fontSize:14,
    fontWeight:"900",
    color:colors.text
  },

  panNewBadge:{
    backgroundColor:colors.primary,
    paddingHorizontal:6,
    paddingVertical:2,
    borderRadius:6
  },

  panNewBadgeText:{
    fontSize:9,
    fontWeight:"900",
    color:"#FFFFFF"
  },

  panBannerDesc:{
    fontSize:11,
    color:colors.secondary,
    lineHeight:16,
    marginTop:3
  }

});
