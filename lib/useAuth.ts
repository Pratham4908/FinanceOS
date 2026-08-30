import {useEffect,useState} from "react";
import {Session} from "@supabase/supabase-js";
import {supabase} from "./supabase";

export function useAuth(){
 const[session,setSession]=useState<Session|null>(null);
 const[loading,setLoading]=useState(true);
 useEffect(()=>{
  let mounted=true;
  (async()=>{
   if(!supabase){if(mounted){setLoading(false);setSession(null)};return}
   const {data}=await supabase.auth.getSession();
   if(mounted){setSession(data.session);setLoading(false)}
   const {data:listener}=supabase.auth.onAuthStateChange((_event,next)=>{
    if(mounted)setSession(next);
   });
   return ()=>listener.subscription.unsubscribe();
  })();
  return()=>{mounted=false};
 },[]);
 return {session,loading};
}
