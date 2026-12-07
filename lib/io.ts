import { Transaction } from "./types";

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const MAX_IMPORT_ROWS = 50_000;
const MAX_BACKUP_ACCOUNTS = 10_000;
const MAX_BACKUP_TRANSACTIONS = 50_000;
const TRANSACTION_TYPES = new Set([
  "income",
  "expense",
  "transfer",
  "investment_buy",
  "investment_sell",
  "refund",
  "fee",
  "liability_payment",
]);
const ACCOUNT_TYPES = new Set(["bank", "cash", "credit_card", "wallet", "investment", "savings"]);
const TRANSACTION_COLUMNS = new Set([
  "id",
  "date",
  "type",
  "amount",
  "category",
  "merchant",
  "accountid",
  "paymentmethod",
  "note",
  "externalid",
]);

export function transactionsToCSV(ts: Transaction[]) {
  const header = "id,date,type,amount,category,merchant,accountId,paymentMethod,note,externalId";
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [
    header,
    ...ts.map((t) =>
      [t.id, t.date, t.type, t.amount, t.category, t.merchant, t.accountId, t.paymentMethod, t.note, t.externalId]
        .map(esc)
        .join(","),
    ),
  ].join("\n");
}

export function financeBackupJSON(data: Record<string, unknown>) {
  return JSON.stringify({ schemaVersion: 2, exportedAt: new Date().toISOString(), ...data }, null, 2);
}

export function parseCSVLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (c === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out;
}

const isValidDate = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0 && Number.isFinite(new Date(value).getTime());

export function csvToTransactions(csv: string): Partial<Transaction>[] {
  if (typeof csv !== "string" || csv.length > MAX_IMPORT_BYTES) return [];

  const cleanCsv = csv.replace(/^\uFEFF/, "");
  const lines = cleanCsv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2 || lines.length - 1 > MAX_IMPORT_ROWS) return [];

  const headers = parseCSVLine(lines[0]).map((header) => header.trim().toLowerCase());
  const hasRequired = ["date", "type", "amount", "category"].every((header) => headers.includes(header));
  if (!hasRequired || headers.some((header) => !TRANSACTION_COLUMNS.has(header))) return [];

  const rows: Partial<Transaction>[] = [];
  for (const line of lines.slice(1)) {
    const values = parseCSVLine(line);
    if (values.length !== headers.length) continue;

    const row: Record<string, string | number> = {};
    headers.forEach((header, index) => {
      const value = (values[index] || "").trim();
      if (!value) return;
      if (header === "amount") {
        row.amount = Number(value);
      } else {
        const key = header === "accountid"
          ? "accountId"
          : header === "paymentmethod"
            ? "paymentMethod"
            : header === "externalid"
              ? "externalId"
              : header;
        row[key] = value;
      }
    });

    if (
      typeof row.date !== "string" ||
      !isValidDate(row.date) ||
      typeof row.type !== "string" ||
      !TRANSACTION_TYPES.has(row.type) ||
      typeof row.amount !== "number" ||
      !Number.isFinite(row.amount) ||
      row.amount <= 0 ||
      typeof row.category !== "string" ||
      !row.category.trim()
    ) {
      continue;
    }
    rows.push(row as Partial<Transaction>);
  }
  return rows;
}

export function validateBackup(data: any): boolean {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    typeof data.schemaVersion !== "number" ||
    !Number.isInteger(data.schemaVersion) ||
    data.schemaVersion < 1 ||
    data.schemaVersion > 2 ||
    !Array.isArray(data.accounts) ||
    !Array.isArray(data.transactions) ||
    data.accounts.length > MAX_BACKUP_ACCOUNTS ||
    data.transactions.length > MAX_BACKUP_TRANSACTIONS
  ) {
    return false;
  }

  for (const key of [
    "assets",
    "liabilities",
    "goals",
    "budgets",
    "holdings",
    "recurring",
    "snapshots",
    "investmentTransactions",
    "documents",
    "alerts",
    "fixedDeposits",
    "savingsSweeps",
  ]) {
    if (data[key] !== undefined && (!Array.isArray(data[key]) || data[key].length > MAX_BACKUP_TRANSACTIONS)) {
      return false;
    }
  }

  for (const account of data.accounts) {
    if (
      !account ||
      typeof account !== "object" ||
      typeof account.id !== "string" ||
      !account.id.trim() ||
      typeof account.type !== "string" ||
      !ACCOUNT_TYPES.has(account.type) ||
      typeof account.balance !== "number" ||
      !Number.isFinite(account.balance)
    ) {
      return false;
    }
  }

  for (const transaction of data.transactions) {
    if (
      !transaction ||
      typeof transaction !== "object" ||
      !isValidDate(transaction.date) ||
      typeof transaction.type !== "string" ||
      !TRANSACTION_TYPES.has(transaction.type) ||
      typeof transaction.amount !== "number" ||
      !Number.isFinite(transaction.amount) ||
      transaction.amount <= 0 ||
      typeof transaction.category !== "string" ||
      !transaction.category.trim()
    ) {
      return false;
    }
  }

  return true;
}
