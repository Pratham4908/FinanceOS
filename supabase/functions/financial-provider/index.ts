// Secure backend boundary for an approved financial-data provider.
// Provider credentials/tokens MUST be stored as server secrets, never in the mobile bundle.
// Replace the provider-specific calls only after selecting a compliant provider.

import {serve} from "https://deno.land/std@0.224.0/http/server.ts";
import {createClient} from "https://esm.sh/@supabase/supabase-js@2";

serve(async(req)=>{
 try{
  const auth=req.headers.get("Authorization");
  if(!auth)return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{"content-type":"application/json"}});
  const supabase=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}}});
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{"content-type":"application/json"}});
  const body=await req.json().catch(()=>({}));
  const action=body.action;
  // Provider-specific OAuth/token exchange goes here.
  // Do not accept bank passwords, UPI PINs, OTPs or CVVs.
  if(!["status","disconnect","sync"].includes(action))return new Response(JSON.stringify({error:"Unsupported action"}),{status:400});
  return new Response(JSON.stringify({ok:true,userId:user.id,action}),{headers:{"content-type":"application/json"}});
 }catch(e){
  return new Response(JSON.stringify({error:"Internal provider gateway error"}),{status:500,headers:{"content-type":"application/json"}});
 }
});
