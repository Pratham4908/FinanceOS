export type ProviderSyncRecord={
 externalId:string;
 connectionId:string;
 accountExternalId:string;
 amount:number;
 currency:string;
 date:string;
 merchant?:string;
 category?:string;
};
export function assertProviderRecordSafe(r:ProviderSyncRecord){
 if(!r.externalId||!r.connectionId||!r.accountExternalId)throw new Error("Invalid provider record");
 if(!Number.isFinite(r.amount))throw new Error("Invalid amount");
 if(r.currency!=="INR")throw new Error("Unexpected currency");
 return true;
}
export const forbiddenClientSecrets=["bankPassword","upiPin","otp","cvv","providerAccessToken","refreshToken"];
