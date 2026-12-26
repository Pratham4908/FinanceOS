import { isInrCurrency, round2 } from "./finance";
import { createId } from "./id";
import { parseCSVLine, splitCsvRecords } from "./io";
import { classifyIndianNarration, parseMultipleSMS } from "./smsTracker";
import { useFinanceStore } from "./store";
import { Transaction, TransactionType } from "./types";

const MAX_STATEMENT_BYTES = 10 * 1024 * 1024;
const MAX_STATEMENT_ROWS = 50_000;
const DAY_MS = 86_400_000;

export interface ParsedStatementRow {
  id: string;
  date: string; // YYYY-MM-DDT12:00:00.000Z or ISO timestamp
  calendarDate: string; // YYYY-MM-DD
  amount: number;
  type: TransactionType;
  category: string;
  merchant: string;
  paymentMethod: string;
  narration: string;
  referenceNo?: string;
  closingBalance?: number;
  externalId: string;
}

export interface StatementDiffResult {
  totalRows: number;
  matchedExistingCount: number;
  missingRows: ParsedStatementRow[];
  matchedRows: ParsedStatementRow[];
  statementClosingBalance?: number;
}

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function parseDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === ",") return parseCSVLine(line);
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === delimiter && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function cleanCell(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim();
  return /^'[=+\-@\t\r]/.test(trimmed) ? trimmed.slice(1).trim() : trimmed;
}

function parseAmountCell(raw: string | undefined): number | undefined {
  const cleaned = cleanCell(raw)
    .replace(/^(?:rs\.?|inr|₹|\$|€|£)\s*/i, "")
    .replace(/,/g, "")
    .replace(/\s*(?:cr|dr)\.?$/i, "")
    .trim();
  if (!cleaned || /^[-–—]+$/.test(cleaned)) return undefined;
  const negativeParen = /^\(([\d.]+)\)$/.exec(cleaned);
  const num = negativeParen ? -Number(negativeParen[1]) : Number(cleaned);
  if (!Number.isFinite(num)) return undefined;
  return round2(num);
}

/**
 * Parses Indian & ISO bank statement dates into a canonical YYYY-MM-DD and ISO string.
 */
export function parseStatementDate(raw: string | undefined): {
  calendarDate: string;
  iso: string;
} | null {
  const full = cleanCell(raw);
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(full)
    ? full : null;
  if (timestamp) {
    const day = parseStatementDate(timestamp.slice(0, 10));
    const time = new Date(timestamp);
    return day && Number.isFinite(time.getTime())
      ? { calendarDate: day.calendarDate, iso: time.toISOString() }
      : null;
  }
  const trimmed = full.split(/\s+/)[0];
  if (!trimmed) return null;

  let year: number | undefined;
  let month: number | undefined;
  let day: number | undefined;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed);
  const dmyMatch =
    /^(\d{1,2})[-/\s.](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|\d{1,2})[-/\s.](\d{2,4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?.*)?$/i.exec(
      full
    ) ||
    /^(\d{1,2})[-/](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|\d{1,2})[-/](\d{2,4})$/i.exec(
      trimmed
    );

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number.isNaN(Number(dmyMatch[2]))
      ? MONTHS[dmyMatch[2].toLowerCase()]
      : Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
    if (year < 100) year += year >= 70 ? 1900 : 2000;
  }

  if (!year || !month || !day || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }

  const calendarDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { calendarDate, iso: utc.toISOString() };
}

function normalizeHeaderName(cell: string): string {
  return cleanCell(cell)
    .toLowerCase()
    .replace(/[^a-z0-9/ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type ColumnMap = {
  dateIdx: number;
  narrationIdx: number;
  debitIdx: number;
  creditIdx: number;
  amountIdx: number;
  typeIdx: number;
  refIdx: number;
  balanceIdx: number;
};

function detectColumnMap(headers: string[]): ColumnMap | null {
  const norm = headers.map(normalizeHeaderName);

  const findIndex = (patterns: RegExp[]) =>
    norm.findIndex((h) => patterns.some((re) => re.test(h)));

  const dateIdx = findIndex([
    /^(txn|transaction|tran|post(?:ing)?)\s*date$/,
    /^date$/,
    /^value\s*(dt|date)$/,
  ]);
  const narrationIdx = findIndex([
    /narration/,
    /particulars/,
    /description/,
    /remarks?/,
    /details?/,
    /merchant/,
    /memo/,
  ]);
  const debitIdx = findIndex([
    /withdrawal/,
    /\bdebit\b/,
    /^dr(\s+amt)?$/,
    /paid\s*out/,
  ]);
  const creditIdx = findIndex([
    /deposit/,
    /\bcredit\b/,
    /^cr(\s+amt)?$/,
    /paid\s*in/,
  ]);
  const amountIdx = findIndex([
    /^(txn|transaction)?\s*amount(\s+(?:inr|usd|eur|gbp|aed|cad|aud|sgd|jpy|chf|cny|hkd))?$/,
    /^amt$/,
  ]);
  const typeIdx = findIndex([
    /^dr\s*\/\s*cr$/,
    /^cr\s*\/\s*dr$/,
    /^dr\s*cr$/,
    /^(txn\s*)?type$/,
    /indicator/,
  ]);
  const refIdx = findIndex([
    /chq\s*\/\s*ref/,
    /ref(erence)?\s*(no|id|num)?/,
    /\butr\b/,
    /\brrn\b/,
    /\bcheque\b/,
  ]);
  const balanceIdx = findIndex([
    /(closing|available|avl|running)?\s*balance/,
  ]);

  const hasMoneyColumns =
    (debitIdx >= 0 && creditIdx >= 0) ||
    debitIdx >= 0 ||
    creditIdx >= 0 ||
    amountIdx >= 0;

  if (dateIdx < 0 || !hasMoneyColumns) return null;

  return {
    dateIdx,
    narrationIdx,
    debitIdx,
    creditIdx,
    amountIdx,
    typeIdx,
    refIdx,
    balanceIdx,
  };
}

function extractInlineReference(narration: string): string | undefined {
  const match =
    /(?:\b(?:upi|utr|rrn|imps|neft)\b[\s:/-]+((?=.*\d)[a-z0-9]{6,22})|\bref(?:\s*no\.?)?\s*[:=/-]?\s*((?=.*\d)[a-z0-9]{6,22}))/i.exec(
      narration
    ) ||
    /(?:UPI|IMPS|NEFT)\/((?=.*\d)[0-9]{6,20})/i.exec(narration);
  const candidate = match?.[1] || match?.[2];
  return candidate ? candidate.trim() : undefined;
}

function inferStatementTypeAndCategory(
  narration: string,
  baseDirection: "income" | "expense"
): { type: TransactionType; category: string; merchant: string; paymentMethod: string } {
  const classified = classifyIndianNarration(narration);
  const lower = narration.toLowerCase();

  let type: TransactionType = baseDirection;
  let category = classified.category;

  if (baseDirection === "income" && /\b(?:reversal|rev\b|refund|cashback\s+rev)\b/i.test(lower)) {
    type = "refund";
    category = /\breversal\b/i.test(lower) ? "Reversal" : "Refund";
  } else if (baseDirection === "expense" && /\b(?:charges?|sms\s*alert\s*fee|annual\s*fee|late\s*fee|markup\s*fee)\b/i.test(lower)) {
    type = "fee";
    category = "Bank Fees";
  } else if (baseDirection === "income" && category === "Other") {
    category = /\bsalary|payroll\b/i.test(lower) ? "Salary" : "Income";
  }

  return {
    type,
    category,
    merchant: classified.cleanMerchant || (baseDirection === "income" ? "Bank Credit" : "Bank Debit"),
    paymentMethod: classified.paymentMethod,
  };
}

function detectDelimiter(lines: string[]): string {
  for (const sample of lines.slice(0, 15)) {
    if (sample.includes("\t") && !sample.includes(",")) return "\t";
    if (sample.split(";").length >= 4 && !sample.includes(",")) return ";";
  }
  return ",";
}

/**
 * Parses Indian & standard bank statement CSV/TSV exports (including top preamble metadata rows).
 */
export function parseBankStatementCsv(
  rawText: string,
  onRejected?: (recordNumber: number, reason: string) => void
): ParsedStatementRow[] {
  if (typeof rawText !== "string" || !rawText.trim() || rawText.length > MAX_STATEMENT_BYTES) {
    return [];
  }

  const clean = rawText.replace(/^\uFEFF/, "");
  const records = splitCsvRecords(clean);
  if (records.length < 2 || records.length > MAX_STATEMENT_ROWS) return [];

  const delimiter = detectDelimiter(records);
  let headerIdx = -1;
  let colMap: ColumnMap | null = null;

  for (let i = 0; i < Math.min(records.length, 40); i++) {
    const cells = parseDelimitedLine(records[i], delimiter);
    if (cells.length < 3) continue;
    const detected = detectColumnMap(cells);
    if (detected) {
      headerIdx = i;
      colMap = detected;
      break;
    }
  }

  if (headerIdx < 0 || !colMap) return [];

  const rows: ParsedStatementRow[] = [];
  const occurrenceCounter = new Map<string, number>();
  const headers = parseDelimitedLine(records[headerIdx], delimiter);
  const currencyIdx = headers.findIndex(header => /^currency(?:\s*code)?$/i.test(cleanCell(header)));
  const foreignMoney = /[$€£¥]|\b(?:USD|EUR|GBP|AED|CAD|AUD|SGD|JPY|CHF|CNY|HKD)\b/i;
  const moneyIndexes = [colMap.debitIdx, colMap.creditIdx, colMap.amountIdx, colMap.balanceIdx].filter(index => index >= 0);
  const foreignHeader = moneyIndexes.some(index => foreignMoney.test(headers[index] || ""));

  for (let i = headerIdx + 1; i < records.length; i++) {
    const cells = parseDelimitedLine(records[i], delimiter);
    if (cells.length < 2) {
      onRejected?.(i + 1, "Incomplete row");
      continue;
    }
    if (foreignHeader || (currencyIdx >= 0 && !isInrCurrency(cleanCell(cells[currencyIdx]))) ||
        moneyIndexes.some(index => foreignMoney.test(cells[index] || ""))) {
      onRejected?.(i + 1, "Foreign currency requires conversion to INR");
      continue;
    }

    const dateInfo = parseStatementDate(cells[colMap.dateIdx]);
    if (!dateInfo) {
      onRejected?.(i + 1, "Invalid date");
      continue;
    }

    const debitAmt = colMap.debitIdx >= 0 ? parseAmountCell(cells[colMap.debitIdx]) : undefined;
    const creditAmt = colMap.creditIdx >= 0 ? parseAmountCell(cells[colMap.creditIdx]) : undefined;
    const singleAmt = colMap.amountIdx >= 0 ? parseAmountCell(cells[colMap.amountIdx]) : undefined;

    let amount = 0;
    let baseDirection: "income" | "expense" | null = null;

    if (debitAmt !== undefined && debitAmt > 0 && (!creditAmt || creditAmt <= 0)) {
      amount = debitAmt;
      baseDirection = "expense";
    } else if (creditAmt !== undefined && creditAmt > 0 && (!debitAmt || debitAmt <= 0)) {
      amount = creditAmt;
      baseDirection = "income";
    } else if (singleAmt !== undefined && Math.abs(singleAmt) > 0) {
      const indicator = colMap.typeIdx >= 0 ? cleanCell(cells[colMap.typeIdx]).toLowerCase() : "";
      const rawCell = cleanCell(cells[colMap.amountIdx]).toLowerCase();
      if (singleAmt < 0 || /\b(dr|debit)\b/.test(indicator) || /\bdr\.?$/.test(rawCell)) {
        amount = Math.abs(singleAmt);
        baseDirection = "expense";
      } else if (/\b(cr|credit)\b/.test(indicator) || /\bcr\.?$/.test(rawCell) || /^\+/.test(rawCell)) {
        amount = Math.abs(singleAmt);
        baseDirection = "income";
      }
    }

    if (!baseDirection || !Number.isFinite(amount) || amount <= 0) {
      onRejected?.(i + 1, "Missing, ambiguous or invalid amount/direction");
      continue;
    }

    const narration =
      (colMap.narrationIdx >= 0 ? cleanCell(cells[colMap.narrationIdx]) : "") || "Bank Statement Entry";
    const rawRef = colMap.refIdx >= 0 ? cleanCell(cells[colMap.refIdx]) : "";
    const normalizedRef =
      rawRef && /\d/.test(rawRef) && !/^0+$/.test(rawRef)
        ? rawRef.replace(/\s+/g, "")
        : extractInlineReference(narration);

    const closingBalance =
      colMap.balanceIdx >= 0 ? parseAmountCell(cells[colMap.balanceIdx]) : undefined;
    const inferred = inferStatementTypeAndCategory(narration, baseDirection);

    const sigKey = `${dateInfo.calendarDate}|${inferred.type}|${amount.toFixed(2)}|${narration
      .toLowerCase()
      .replace(/\s+/g, " ")
      .slice(0, 64)}`;
    const occ = (occurrenceCounter.get(sigKey) || 0) + 1;
    occurrenceCounter.set(sigKey, occ);

    const externalId = normalizedRef
      ? `finance-reference:${normalizedRef.toLowerCase()}`
      : `stmt:${sigKey}#${occ}`;

    rows.push({
      id: `stmt-row-${i}-${occ}`,
      date: dateInfo.iso,
      calendarDate: dateInfo.calendarDate,
      amount: round2(amount),
      type: inferred.type,
      category: inferred.category,
      merchant: inferred.merchant,
      paymentMethod: inferred.paymentMethod,
      narration,
      referenceNo: normalizedRef,
      closingBalance,
      externalId,
    });
  }

  return rows;
}

/**
 * Fallback parser for unstructured multi-line statement / bank-email text when no CSV header exists.
 */
export function parseStatementTextOrCsv(
  rawText: string, onRejected?: (recordNumber: number, reason: string) => void
): ParsedStatementRow[] {
  const csvRows = parseBankStatementCsv(rawText, onRejected);
  if (csvRows.length > 0) return csvRows;
  if (onRejected) {
    let rejected = false;
    parseBankStatementCsv(rawText, () => { rejected = true; });
    if (rejected) return [];
  }
  if (csvRows.length > 0) return csvRows;

  const smsAlerts = parseMultipleSMS(rawText);
  return smsAlerts.filter((alert, index) => {
    if (isInrCurrency(alert.currency)) return true;
    onRejected?.(index + 1, "Foreign currency requires conversion to INR");
    return false;
  }).map((alert) => {
    const calendarDate = alert.date.slice(0, 10);
    return {
      id: alert.id,
      date: alert.date,
      calendarDate,
      amount: round2(alert.amount),
      type: alert.transactionType || alert.type,
      category: alert.category,
      merchant: alert.merchant,
      paymentMethod: alert.paymentMethod,
      narration: alert.rawText.slice(0, 140),
      referenceNo: alert.referenceNo,
      closingBalance: alert.availableBalance,
      externalId: alert.externalId || alert.id,
    };
  });
}

function directionBucket(type: TransactionType): "in" | "out" | "transfer" {
  if (type === "income" || type === "refund" || type === "investment_sell") return "in";
  if (type === "transfer") return "transfer";
  return "out";
}

function calendarDateMs(dateStr: string): number {
  const isoDay = dateStr.slice(0, 10);
  const parsed = parseStatementDate(isoDay);
  if (parsed) return new Date(parsed.iso).getTime();
  const ms = new Date(dateStr).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function transactionMatchesAccount(tx: Transaction, accountId: string, dir: "in" | "out" | "transfer"): boolean {
  if (tx.accountId === accountId) return true;
  if (tx.type === "transfer" && tx.destinationAccountId === accountId && dir === "in") {
    return true;
  }
  return false;
}

/**
 * Computes a 1-to-1 greedy diff between a parsed bank statement and saved ledger entries
 * so missed-SMS transactions are surfaced while existing SMS/voice/manual entries are skipped.
 */
export function diffStatementAgainstLedger(
  statementRows: ParsedStatementRow[],
  existingTransactions: Transaction[],
  targetAccountId: string
): StatementDiffResult {
  const usedExistingIds = new Set<string>();
  const matchedRows: ParsedStatementRow[] = [];
  const missingRows: ParsedStatementRow[] = [];
  let statementClosingBalance: number | undefined;
  const byReference = new Map<string, Transaction[]>();
  const byAmount = new Map<number, Transaction[]>();
  const addRef = (key: string, tx: Transaction) => {
    if (!key) return;
    const normalized = key.toLowerCase();
    const bucket = byReference.get(normalized) || [];
    bucket.push(tx);
    byReference.set(normalized, bucket);
  };
  for (const tx of existingTransactions) {
    if (tx.accountId !== targetAccountId &&
      !(tx.type === "transfer" && tx.destinationAccountId === targetAccountId)) continue;
    if (tx.externalId) {
      addRef(tx.externalId, tx);
      if (tx.externalId.toLowerCase().startsWith("finance-reference:")) {
        addRef(tx.externalId.slice("finance-reference:".length), tx);
      }
    }
    for (const tag of tx.tags || []) {
      if (tag.toLowerCase().startsWith("ref:")) addRef(tag.slice(4), tx);
    }
    const cents = Math.round(tx.amount * 100);
    const bucket = byAmount.get(cents) || [];
    bucket.push(tx);
    byAmount.set(cents, bucket);
  }

  for (const row of statementRows) {
    if (row.closingBalance !== undefined) {
      statementClosingBalance = row.closingBalance;
    }

    const rowDir = directionBucket(row.type);
    const rowDayMs = calendarDateMs(row.calendarDate);
    const rowRefLower = row.referenceNo?.toLowerCase();

    // 1. Exact reference / UTR / statement externalId match
    const refMatch = [
      ...(byReference.get(`stmt-account:${targetAccountId}:${row.externalId}`.toLowerCase()) || []),
      ...(byReference.get(row.externalId.toLowerCase()) || []),
      ...(rowRefLower ? byReference.get(rowRefLower) || [] : []),
    ].find((tx) => !usedExistingIds.has(tx.id));

    if (refMatch) {
      usedExistingIds.add(refMatch.id);
      matchedRows.push(row);
      continue;
    }

    // 2. Greedy 1-to-1 match by account + amount + flow direction within +/- 1 calendar day
    const candidates = (byAmount.get(Math.round(row.amount * 100)) || [])
      .filter((tx) => {
        if (usedExistingIds.has(tx.id)) return false;
        if (!transactionMatchesAccount(tx, targetAccountId, rowDir)) return false;
        if (Math.abs(round2(tx.amount) - row.amount) > 0.01) return false;

        const txDir = tx.type === "transfer"
          ? (tx.destinationAccountId === targetAccountId ? "in" : "out")
          : directionBucket(tx.type);
        const compatibleDirection = txDir === rowDir;
        if (!compatibleDirection) return false;

        const merchant = (tx.merchant || "").trim().toLowerCase();
        if (merchant.length < 3 || !row.narration.toLowerCase().includes(merchant)) return false;

        const txDayMs = calendarDateMs(tx.date);
        return Math.abs(txDayMs - rowDayMs) <= DAY_MS * 1.5;
      })
      .sort((a, b) => {
        const aDiff = Math.abs(calendarDateMs(a.date) - rowDayMs);
        const bDiff = Math.abs(calendarDateMs(b.date) - rowDayMs);
        if (aDiff !== bDiff) return aDiff - bDiff;

        const rowNarration = row.narration.toLowerCase();
        const aMerch = (a.merchant || "").trim().toLowerCase();
        const bMerch = (b.merchant || "").trim().toLowerCase();
        const aHits = aMerch.length >= 3 && rowNarration.includes(aMerch) ? 1 : 0;
        const bHits = bMerch.length >= 3 && rowNarration.includes(bMerch) ? 1 : 0;
        return bHits - aHits;
      });

    if (candidates.length > 0) {
      usedExistingIds.add(candidates[0].id);
      matchedRows.push(row);
    } else {
      missingRows.push(row);
    }
  }

  return {
    totalRows: statementRows.length,
    matchedExistingCount: matchedRows.length,
    missingRows,
    matchedRows,
    statementClosingBalance,
  };
}

/**
 * Imports only unmatched statement transactions into the ledger for the selected account.
 */
export function importMissingStatementRows(
  diff: StatementDiffResult,
  targetAccountId: string
): { importedCount: number; skippedDuplicates: number } {
  if (!diff.missingRows.length) {
    return { importedCount: 0, skippedDuplicates: diff.matchedExistingCount };
  }

  const store = useFinanceStore.getState();
  const account = store.accounts.find(item => item.id === targetAccountId);
  if (!account || !isInrCurrency(account.currency)) {
    throw new Error("Choose an INR account before importing this statement.");
  }
  const txToImport: Partial<Transaction>[] = diff.missingRows.map((row) => ({
    id: createId(),
    accountId: targetAccountId,
    amount: row.amount,
    type: row.type,
    category: row.category,
    merchant: row.merchant,
    paymentMethod: row.paymentMethod,
    note: row.referenceNo
      ? `Statement import · Ref ${row.referenceNo}`
      : `Statement import · ${row.narration.slice(0, 80)}`,
    date: row.date,
    source: "sync",
    externalId: `stmt-account:${targetAccountId}:${row.externalId}`,
    tags: row.referenceNo
      ? [`ref:${row.referenceNo.toLowerCase()}`, "statement_import"]
      : ["statement_import"],
  }));

  const importedCount = store.importTransactions(txToImport);
  return {
    importedCount,
    skippedDuplicates: diff.matchedExistingCount + (txToImport.length - importedCount),
  };
}
