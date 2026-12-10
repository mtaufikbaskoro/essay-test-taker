import { normalizeText } from "./normalize";

export type WinnowingOptions = {
  /** Length of each character k-gram (default: 5) */
  k?: number;
  /** Sliding window size over k-gram hashes (default: 4) */
  windowSize?: number;
};

/**
 * FNV-1a 32-bit hash for a string k-gram.
 */
function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Extract Winnowing fingerprint hashes from whitespace-stripped normalized text.
 */
function buildFingerprints(
  compactText: string,
  k: number,
  windowSize: number
): Set<number> {
  const fingerprints = new Set<number>();
  if (compactText.length === 0) return fingerprints;

  const effectiveK = Math.max(1, Math.min(k, compactText.length));
  const hashes: number[] = [];

  for (let i = 0; i <= compactText.length - effectiveK; i++) {
    hashes.push(fnv1aHash(compactText.slice(i, i + effectiveK)));
  }

  if (hashes.length === 0) return fingerprints;

  if (hashes.length <= windowSize) {
    let minHash = hashes[0];
    for (let i = 1; i < hashes.length; i++) {
      if (hashes[i] <= minHash) {
        minHash = hashes[i];
      }
    }
    fingerprints.add(minHash);
    return fingerprints;
  }

  let prevMinIdx = -1;
  for (let start = 0; start <= hashes.length - windowSize; start++) {
    let minIdx = start;
    for (let j = start + 1; j < start + windowSize; j++) {
      // Rightmost minimum tie-breaking per Winnowing specification
      if (hashes[j] <= hashes[minIdx]) {
        minIdx = j;
      }
    }
    if (minIdx !== prevMinIdx) {
      fingerprints.add(hashes[minIdx]);
      prevMinIdx = minIdx;
    }
  }

  return fingerprints;
}

/**
 * Compute Winnowing fingerprint similarity (Jaccard index) in [0, 1].
 */
export function winnowingSimilarity(
  rawA: string,
  rawB: string,
  options: WinnowingOptions = {}
): number {
  const k = options.k ?? 5;
  const windowSize = options.windowSize ?? 4;

  const compactA = normalizeText(rawA).replace(/\s+/g, "");
  const compactB = normalizeText(rawB).replace(/\s+/g, "");

  if (compactA.length === 0 || compactB.length === 0) return 0;
  if (compactA === compactB) return 1;

  const effectiveK = Math.max(
    1,
    Math.min(k, compactA.length, compactB.length)
  );

  const fpA = buildFingerprints(compactA, effectiveK, windowSize);
  const fpB = buildFingerprints(compactB, effectiveK, windowSize);

  if (fpA.size === 0 || fpB.size === 0) return 0;

  let intersection = 0;
  for (const hash of fpA) {
    if (fpB.has(hash)) {
      intersection++;
    }
  }

  const union = fpA.size + fpB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
