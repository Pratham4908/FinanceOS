import { TransactionType } from "./types";

export type VoiceLanguage = "en" | "hi" | "hinglish" | "mr";

export type VoiceCaptureMode = "tap_to_talk" | "continuous" | "background";

export type VoiceMissingField = "amount" | "description" | "category" | "account";

export interface VoiceTransactionDraft {
  tempId: string;
  type: TransactionType;
  amount: number | null;
  currency: string;
  description: string;
  merchant: string | null;
  category: string;
  subcategory?: string;
  paymentMethod: string | null;
  accountTail?: string;
  matchedAccountId?: string;
  date: string; // ISO string or YYYY-MM-DD local resolved
  transactionTime?: string;
  source: "voice";
  language: VoiceLanguage;
  confidence: number;
  requiresConfirmation: boolean;
  clarificationNeeded: boolean;
  clarificationPrompt?: string;
  missingFields: VoiceMissingField[];
  rawSegment: string;
}

export type VoiceCommandType =
  | "edit_last_amount"
  | "edit_last_payment_method"
  | "edit_last_category"
  | "delete_last_voice"
  | "query_today_expenses"
  | "query_last_transaction";

export interface ParsedVoiceCommand {
  type: VoiceCommandType;
  amount?: number;
  paymentMethod?: string;
  category?: string;
  requiresConfirmation?: boolean;
  rawText: string;
}

export interface VoiceParseResult {
  transcript: string;
  detectedLanguage: VoiceLanguage;
  isCommand: boolean;
  command?: ParsedVoiceCommand;
  items: VoiceTransactionDraft[];
  needsClarification: boolean;
  clarificationPrompt?: string;
}
