export function required(value:any){return value!==undefined&&value!==null&&String(value).trim().length>0;}
export function positive(value:any){const n=Number(value);return Number.isFinite(n)&&n>0;}
export function nonNegative(value:any){const n=Number(value);return Number.isFinite(n)&&n>=0;}
export function safeError(error:any,fallback="Something went wrong."){
  const message=typeof error?.message==="string"?error.message.trim():"";
  return message&&message.length<220?message:fallback;
}
export function maskAccount(value?:string){if(!value)return "••••";return value.length<=4?value:`•••• ${value.slice(-4)}`;}
