import {
  ConnectorAccount,
  ConnectorTransaction,
  FinancialConnector
} from "./financialConnector";

const ACCOUNTS:ConnectorAccount[]=[
  {
    id:"mock_bank_primary",
    name:"Primary Savings",
    institution:"Finance OS Demo Bank",
    mask:"1234",
    currency:"INR",
    balance:58250
  },
  {
    id:"mock_bank_credit",
    name:"Everyday Account",
    institution:"Finance OS Demo Bank",
    mask:"5678",
    currency:"INR",
    balance:18420
  }
];

const TRANSACTIONS:ConnectorTransaction[]=[
  {
    externalId:"mock_tx_salary_001",
    accountId:"mock_bank_primary",
    amount:45000,
    type:"income",
    date:"2026-08-01",
    merchant:"Employer",
    category:"Salary"
  },
  {
    externalId:"mock_tx_food_001",
    accountId:"mock_bank_primary",
    amount:450,
    type:"expense",
    date:"2026-08-05",
    merchant:"Restaurant",
    category:"Food"
  },
  {
    externalId:"mock_tx_shop_001",
    accountId:"mock_bank_primary",
    amount:1250,
    type:"expense",
    date:"2026-08-08",
    merchant:"Online Store",
    category:"Shopping"
  },
  {
    externalId:"mock_tx_fee_001",
    accountId:"mock_bank_primary",
    amount:25,
    type:"fee",
    date:"2026-08-10",
    merchant:"Finance OS Demo Bank",
    category:"Bank Fee"
  },
  {
    externalId:"mock_tx_income_001",
    accountId:"mock_bank_credit",
    amount:12000,
    type:"income",
    date:"2026-08-12",
    merchant:"Freelance Client",
    category:"Freelance"
  },
  {
    externalId:"mock_tx_food_002",
    accountId:"mock_bank_credit",
    amount:380,
    type:"expense",
    date:"2026-08-14",
    merchant:"Cafe",
    category:"Food"
  }
];

let connected=false;

export const mockFinancialProvider:
  FinancialConnector={

  provider:"mock-financial-provider",

  async startConsent(){

    connected=true;

    return {
      redirectUrl:
        "financeos://mock-provider/consent?status=approved",
      state:
        `mock_state_${Date.now()}`
    };
  },

  async completeConsent(
    _callbackUrl:string,
    _state:string
  ){

    if(!connected){
      throw new Error(
        "Mock provider consent has not started."
      );
    }

    return {
      connectionId:
        "mock_connection_001"
    };
  },

  async listAccounts(
    _connectionId:string
  ){

    return ACCOUNTS.map(
      account=>({...account})
    );
  },

  async listTransactions(
    _connectionId:string,
    accountId:string,
    since?:string
  ){

    return TRANSACTIONS
      .filter(
        transaction=>
          transaction.accountId===accountId
      )
      .filter(
        transaction=>
          !since ||
          transaction.date>=since
      )
      .map(
        transaction=>({...transaction})
      );
  },

  async disconnect(
    _connectionId:string
  ){

    connected=false;

  }
};
