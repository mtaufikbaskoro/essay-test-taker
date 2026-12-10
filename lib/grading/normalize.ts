/**
 * Text normalization utilities for essay similarity grading.
 */

/**
 * Normalize plain text for comparison:
 * - Convert to lowercase
 * - Remove punctuation/symbols while keeping Unicode letters, numbers, and spaces
 * - Collapse consecutive whitespace into single spaces and trim
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Count words in a plain-text string.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
