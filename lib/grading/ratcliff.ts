import { normalizeText } from "./normalize";

type SubstringMatch = {
  startA: number;
  startB: number;
  length: number;
};

/**
 * Find the longest common contiguous substring between `a[aStart..aEnd)` and `b[bStart..bEnd)`.
 */
function findLongestCommonSubstring(
  a: string,
  aStart: number,
  aEnd: number,
  b: string,
  bStart: number,
  bEnd: number
): SubstringMatch | null {
  const lenA = aEnd - aStart;
  const lenB = bEnd - bStart;
  if (lenA <= 0 || lenB <= 0) return null;

  let prev = new Int32Array(lenB + 1);
  let curr = new Int32Array(lenB + 1);

  let bestLength = 0;
  let bestEndA = 0;
  let bestEndB = 0;

  for (let i = 1; i <= lenA; i++) {
    const chA = a.charCodeAt(aStart + i - 1);
    for (let j = 1; j <= lenB; j++) {
      if (chA === b.charCodeAt(bStart + j - 1)) {
        const val = prev[j - 1] + 1;
        curr[j] = val;
        if (val > bestLength) {
          bestLength = val;
          bestEndA = aStart + i;
          bestEndB = bStart + j;
        }
      } else {
        curr[j] = 0;
      }
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
    curr.fill(0);
  }

  if (bestLength === 0) return null;

  return {
    startA: bestEndA - bestLength,
    startB: bestEndB - bestLength,
    length: bestLength,
  };
}

/**
 * Compute Ratcliff/Obershelp (Gestalt Pattern Matching) similarity in [0, 1].
 * Uses an explicit stack to avoid call-stack overflow on long essay texts.
 */
export function ratcliffSimilarity(rawA: string, rawB: string): number {
  const a = normalizeText(rawA);
  const b = normalizeText(rawB);

  if (a.length === 0 || b.length === 0) return 0;
  if (a === b) return 1;

  let matchedChars = 0;
  const stack: Array<[number, number, number, number]> = [
    [0, a.length, 0, b.length],
  ];

  while (stack.length > 0) {
    const [aStart, aEnd, bStart, bEnd] = stack.pop()!;
    const match = findLongestCommonSubstring(a, aStart, aEnd, b, bStart, bEnd);
    if (!match) continue;

    matchedChars += match.length;

    // Left remaining segments
    if (match.startA > aStart && match.startB > bStart) {
      stack.push([aStart, match.startA, bStart, match.startB]);
    }

    // Right remaining segments
    const nextA = match.startA + match.length;
    const nextB = match.startB + match.length;
    if (nextA < aEnd && nextB < bEnd) {
      stack.push([nextA, aEnd, nextB, bEnd]);
    }
  }

  return (2 * matchedChars) / (a.length + b.length);
}
