type Level="info"|"warn"|"error";
function write(level:Level,message:string,meta?:Record<string,unknown>){
 const safeMeta=meta?Object.fromEntries(Object.entries(meta).filter(([k])=>!/(amount|merchant|account|transaction|balance|token|password|pin|otp|cvv)/i.test(k))):undefined;
 if(level==="error")console.error(`[Finance OS] ${message}`,safeMeta||"");
 else if(level==="warn")console.warn(`[Finance OS] ${message}`,safeMeta||"");
 else console.info(`[Finance OS] ${message}`,safeMeta||"");
}
export const logger={info:(m:string,x?:Record<string,unknown>)=>write("info",m,x),warn:(m:string,x?:Record<string,unknown>)=>write("warn",m,x),error:(m:string,x?:Record<string,unknown>)=>write("error",m,x)};
