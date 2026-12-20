export interface BankSMSPreset {
  bank: string;
  sender: string;
  text: string;
  expectedAmount: number;
  type: "expense" | "income";
}

export const SAMPLE_INDIAN_SMS_PRESETS: BankSMSPreset[] = [
  {
    bank: "HDFC Bank",
    sender: "AD-HDFCBK",
    text: "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 19:42 via UPI. Ref 4291802912. Avail Bal: Rs 45,200.00.",
    expectedAmount: 650,
    type: "expense",
  },
  {
    bank: "State Bank of India",
    sender: "VK-SBIINB",
    text: "Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.",
    expectedAmount: 145000,
    type: "income",
  },
  {
    bank: "HDFC Bank (Credit Card)",
    sender: "AD-HDFCCC",
    text: "Txn Alert: INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Avail Limit: Rs 1,96,751.00.",
    expectedAmount: 3249,
    type: "expense",
  },
  {
    bank: "ICICI Bank",
    sender: "JM-ICICIB",
    text: "ICICI Bank Alert: Rs 15,000.00 debited from A/c **5678 on 15-Oct-26 for SIP debit BSE STAR MF. Ref 901284.",
    expectedAmount: 15000,
    type: "expense",
  },
  {
    bank: "Kotak Mahindra Bank",
    sender: "AX-KOTAKB",
    text: "Kotak Bank Alert: Rs. 380.00 debited from A/c **3312 on 18-Oct-26 towards UBER INDIA. Ref: 80921.",
    expectedAmount: 380,
    type: "expense",
  },
  {
    bank: "Axis Bank",
    sender: "VM-AXISBK",
    text: "Axis Bank: Rs 2,400.00 paid towards TATA POWER ELECTRICITY from A/C 4264 on 22-Oct-26. UPI Ref: AX4910281.",
    expectedAmount: 2400,
    type: "expense",
  },
  {
    bank: "Google Pay / PhonePe UPI",
    sender: "AD-GPAYIN",
    text: "Paid Rs 520.00 to ZOMATO via UPI on 21-Oct-26. UPI Ref 4291084201. A/C ending 4821.",
    expectedAmount: 520,
    type: "expense",
  },
  {
    bank: "Paytm Payments Bank",
    sender: "VM-PAYTMB",
    text: "Received Rs. 2,500.00 in your Paytm Wallet from ROHIT VERMA on 24-Oct-26 via UPI. Ref 9012831.",
    expectedAmount: 2500,
    type: "income",
  },
];

export const SAMPLE_INDIAN_SMS_ALERTS: string[] = SAMPLE_INDIAN_SMS_PRESETS.map((p) => p.text);
