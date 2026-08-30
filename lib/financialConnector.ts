export type ConnectorAccount={id:string;name:string;institution:string;mask?:string;currency:string;balance:number};
export type ConnectorTransaction={externalId:string;accountId:string;amount:number;type:"income"|"expense"|"fee";date:string;merchant?:string;category?:string};
export interface FinancialConnector{
 provider:string;
 startConsent():Promise<{redirectUrl:string;state:string}>;
 completeConsent(callbackUrl:string,state:string):Promise<{connectionId:string}>;
 listAccounts(connectionId:string):Promise<ConnectorAccount[]>;
 listTransactions(connectionId:string,accountId:string,since?:string):Promise<ConnectorTransaction[]>;
 disconnect(connectionId:string):Promise<void>;
}
export function connectorSecurityRules(){
 return ["OAuth/consent only","Never collect bank password","Never collect UPI PIN","Never collect OTP","Never collect CVV","Use provider tokens server-side","Encrypt provider secrets","Scope all data by authenticated user"];
}
