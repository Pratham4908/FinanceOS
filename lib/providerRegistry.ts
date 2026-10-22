import {
  FinancialConnector
} from "./financialConnector";
import {
  mockFinancialProvider
} from "./mockFinancialProvider";

export type ProviderAvailability =
  | "available"
  | "not_configured";

export type ProviderDescriptor = {
  id:string;
  name:string;
  description:string;
  availability:ProviderAvailability;
  connector?:FinancialConnector;
};

const providers:ProviderDescriptor[]=[
  {
    id:"mock-financial-provider",
    name:"Finance OS Demo Bank",
    description:
      "Development-only simulated financial provider for testing consent, account import and transaction synchronization.",
    availability:"not_configured",
    connector:mockFinancialProvider
  },
  {
    id:"approved-provider",
    name:"Approved Financial Provider",
    description:
      "Consent/OAuth connection through an approved financial-data provider.",
    availability:"not_configured"
  }
];

export function listProviders(){
  return providers;
}

export function getProvider(
  id:string
){
  return providers.find(
    x=>x.id===id
  );
}

export function getAvailableProviders(){
  return providers.filter(
    x=>x.availability==="available"
  );
}

export function isProviderAvailable(
  id:string
){
  return getProvider(id)?.availability==="available";
}
