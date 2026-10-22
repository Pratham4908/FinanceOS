import {supabase} from "./supabase";
import {useFinanceStore} from "./store";

export async function signInWithEmail(email:string,password:string){
 if(!supabase)throw new Error("Supabase is not configured.");
 const {data,error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
 if(error)throw error; return data;
}
export async function signUpWithEmail(email:string,password:string){
 if(!supabase)throw new Error("Supabase is not configured.");
 const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password});
 if(error)throw error; return data;
}
export async function sendPasswordReset(email:string){
 if(!supabase)throw new Error("Supabase is not configured.");
 const redirectTo=process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL;
 const {error}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),redirectTo?{redirectTo}:undefined);
 if(error)throw error;
}
export async function signOut(){
 useFinanceStore.getState().clearUserData();
 if(!supabase)return;
 const {error}=await supabase.auth.signOut();if(error)throw error;
}
