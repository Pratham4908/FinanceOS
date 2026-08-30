export type ConsentStatus="disconnected"|"pending"|"connected"|"revoked"|"error";
export type ConsentConnection={id:string;provider:string;institution:string;status:ConsentStatus;createdAt:string;lastSyncedAt?:string};
export function canSync(status:ConsentStatus){return status==="connected";}
export function canRevoke(status:ConsentStatus){return status==="connected"||status==="error";}
export function beginConsent(provider:string,institution:string):ConsentConnection{
 return{id:`conn_${Date.now()}`,provider,institution,status:"pending",createdAt:new Date().toISOString()};
}
