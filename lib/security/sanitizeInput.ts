import xss, { type IFilterXSSOptions } from "xss";

const strictPlainTextXssOptions: IFilterXSSOptions = {
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style"],
};

export function sanitizePlainText(rawInput: string): string {
  if (typeof rawInput !== "string") {
    return "";
  }

  return xss(rawInput.trim(), strictPlainTextXssOptions)
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeChesscomUsername(rawUsername: string): string {
  const sanitizedText = sanitizePlainText(rawUsername).replace(/^@+/, "");
  return sanitizedText.toLowerCase();
}

export function escapePostgrestIlikePattern(rawSearchTerm: string): string {
  return sanitizePlainText(rawSearchTerm).replace(/[%_,()]/g, "");
}
