export type DocumentCategory =
  | "receipt"
  | "invoice"
  | "statement"
  | "tax"
  | "investment"
  | "insurance"
  | "loan"
  | "other";

export type FinanceDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  fileName: string;
  fileUri: string;
  mimeType?: string;
  size?: number;
  amount?: number;
  documentDate?: string;
  notes?: string;
  createdAt: string;
};

export const documentCategories: DocumentCategory[] = [
  "receipt",
  "invoice",
  "statement",
  "tax",
  "investment",
  "insurance",
  "loan",
  "other",
];

export function documentCategoryLabel(
  category: DocumentCategory
) {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function matchesDocument(
  document: FinanceDocument,
  query: string
) {
  const q = query.trim().toLowerCase();

  if (!q) return true;

  return [
    document.name,
    document.fileName,
    document.category,
    document.notes || "",
  ]
    .join(" ")
    .toLowerCase()
    .includes(q);
}
