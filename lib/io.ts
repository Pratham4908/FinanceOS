import { parseLedgerDate } from "./finance";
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
  "subcategory",
  "merchant",
  "accountid",
  "destinationaccountid",
  "paymentmethod",
  "note",
  "externalid",
  "tags",
  "receipturi",
  "source",
    "currency",
]);

function neutralizeFormulaInjection(raw: string): string {
  // Prefix spreadsheet formula metacharacters (=, +, -, @, tab, CR) unless it's a valid negative/positive number literal
  if (/^[=+\-@\t\r]/.test(raw) && !/^-?\d+(?:\.\d+)?$/.test(raw)) {
    return `'${raw}`;
  }
  return raw;
}

export function transactionsToCSV(ts: Transaction[]) {
  const header =
    "id,date,type,amount,category,subcategory,merchant,accountId,destinationAccountId,paymentMethod,note,externalId,tags,receiptUri,source,currency";
  const esc = (v: unknown) => {
    const raw = Array.isArray(v) ? v.join(";") : String(v ?? "");
    const safe = neutralizeFormulaInjection(raw);
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [
    header,
    ...ts.map((t) =>
      [
        t.id,
        t.date,
        t.type,
        t.amount,
        t.category,
        t.subcategory,
        t.merchant,
        t.accountId,
        t.destinationAccountId,
        t.paymentMethod,
        t.note,
        t.externalId,
        t.tags,
        t.receiptUri,
        t.source,
          t.currency,
      ]
        .map(esc)
        .join(",")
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

/** Splits CSV text into logical records respecting quoted multi-line fields. */
export function splitCsvRecords(csv: string): string[] {
  const records: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (c === '"') {
      if (quoted && csv[i + 1] === '"') {
        cur += '""';
        i++;
      } else {
        quoted = !quoted;
        cur += c;
      }
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && csv[i + 1] === "\n") i++;
      if (cur.trim().length > 0) records.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  if (cur.trim().length > 0) records.push(cur);
  return records;
}

const isValidDate = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0 && parseLedgerDate(value.trim()) !== null;

export function isSafeAttachmentUri(uri: unknown): boolean {
  if (uri == null || uri === "") return true;
  if (typeof uri !== "string") return false;
  const trimmed = uri.trim();
  if (!trimmed) return true;
  if (/^ref-note:[A-Za-z0-9._-]+$/i.test(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.startsWith("https://") ||
    lower.startsWith("file://") ||
    lower.startsWith("content://") ||
    lower.startsWith("blob:") ||
    lower.startsWith("data:image/") ||
    lower.startsWith("data:application/pdf") ||
    lower.startsWith("assets/")
  );
}

function isValidTransferDestinations(row: {
  type?: unknown;
  accountId?: unknown;
  destinationAccountId?: unknown;
}): boolean {
  if (row.type !== "transfer") return true;
  const dest = typeof row.destinationAccountId === "string" ? row.destinationAccountId.trim() : "";
  if (!dest) return false;
  const src = typeof row.accountId === "string" ? row.accountId.trim() : "";
  if (src && src === dest) return false;
  return true;
}

export function csvToTransactions(csv: string): Partial<Transaction>[] {
  if (typeof csv !== "string" || csv.length > MAX_IMPORT_BYTES) return [];

  const cleanCsv = csv.replace(/^\uFEFF/, "");
  const records = splitCsvRecords(cleanCsv);
  if (records.length < 2 || records.length - 1 > MAX_IMPORT_ROWS) return [];

  const headers = parseCSVLine(records[0]).map((header) => header.trim().toLowerCase());
  const hasRequired = ["date", "type", "amount", "category"].every((header) => headers.includes(header));
  if (!hasRequired || headers.some((header) => !TRANSACTION_COLUMNS.has(header))) return [];

  const rows: Partial<Transaction>[] = [];
  for (const record of records.slice(1)) {
    const values = parseCSVLine(record);
    if (values.length !== headers.length) continue;

    const row: Record<string, string | number | string[]> = {};
    headers.forEach((header, index) => {
      let value = (values[index] || "").trim();
      // Strip formula-neutralizing prefix if exported by FinanceOS
      if (/^'[=+\-@\t\r]/.test(value)) {
        value = value.slice(1);
      }
      if (!value) return;
      if (header === "amount") {
        row.amount = Number(value);
      } else if (header === "tags") {
        row.tags = value
          .split(";")
          .map((tag) => tag.trim())
          .filter(Boolean);
      } else {
        const key =
          header === "accountid"
            ? "accountId"
            : header === "destinationaccountid"
              ? "destinationAccountId"
              : header === "paymentmethod"
                ? "paymentMethod"
                : header === "externalid"
                  ? "externalId"
                  : header === "receipturi"
                    ? "receiptUri"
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
      !row.category.trim() ||
      (row.receiptUri !== undefined && !isSafeAttachmentUri(row.receiptUri)) ||
      !isValidTransferDestinations(row)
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
    "archivedAccounts",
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
    if (data[key] !== undefined) {
      if (!Array.isArray(data[key]) || data[key].length > MAX_BACKUP_TRANSACTIONS) {
        return false;
      }
      if (!data[key].every((entry: unknown) => entry !== null && typeof entry === "object" && !Array.isArray(entry))) {
        return false;
      }
    }
  }

  for (const account of [...data.accounts, ...(data.archivedAccounts || [])]) {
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
      !transaction.category.trim() ||
      !isSafeAttachmentUri(transaction.receiptUri) ||
      !isValidTransferDestinations(transaction)
    ) {
      return false;
    }
  }

  if (Array.isArray(data.documents)) {
    for (const doc of data.documents) {
      if (!isSafeAttachmentUri(doc.fileUri ?? doc.uri)) {
        return false;
      }
    }
  }

  return true;
}
