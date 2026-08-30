export type ProviderAdapter={
 name:string;
 createConsent:(userId:string,redirectUri:string)=>Promise<{url:string;state:string}>;
 exchangeConsent:(userId:string,code:string,state:string)=>Promise<{connectionId:string}>;
 listAccounts:(connectionId:string)=>Promise<any[]>;
 listTransactions:(connectionId:string,since?:string)=>Promise<any[]>;
 revoke:(connectionId:string)=>Promise<void>;
};
// Implement this interface only for a provider after its current API, consent,
// security and compliance requirements have been reviewed.
