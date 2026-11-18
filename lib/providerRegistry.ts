import {
  FinancialConnector
} from "./financialConnector";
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
    id:"approved-provider",
    name:"Financial data provider",
    description:
      "A consent-based connection will be available after a provider and its server-side integration are configured.",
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
