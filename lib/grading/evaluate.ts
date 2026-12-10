import { ratcliffSimilarity } from "./ratcliff";
import { winnowingSimilarity, type WinnowingOptions } from "./winnowing";

export type GradingResult = {
  ratcliffScore: number;
  winnowingScore: number;
  combinedScore: number;
  score: number;
};

export type EvaluateOptions = {
  ratcliffWeight?: number;
  winnowingWeight?: number;
  winnowing?: WinnowingOptions;
};

/**
 * Evaluate a student's plain-text essay answer against an answer key
 * using Ratcliff/Obershelp and Winnowing similarity algorithms.
 */
export function evaluateEssayAnswer(
  studentAnswer: string,
  answerKey: string,
  maxScore: number,
  options: EvaluateOptions = {}
): GradingResult {
  const ratcliffWeight = options.ratcliffWeight ?? 0.5;
  const winnowingWeight = options.winnowingWeight ?? 0.5;
  const totalWeight = ratcliffWeight + winnowingWeight;

  if (!studentAnswer.trim() || !answerKey.trim() || maxScore <= 0 || totalWeight <= 0) {
    return {
      ratcliffScore: 0,
      winnowingScore: 0,
      combinedScore: 0,
      score: 0,
    };
  }

  const ratcliffScore = ratcliffSimilarity(studentAnswer, answerKey);
  const winnowingScore = winnowingSimilarity(
    studentAnswer,
    answerKey,
    options.winnowing
  );

  const combinedScore =
    (ratcliffScore * ratcliffWeight + winnowingScore * winnowingWeight) /
    totalWeight;
  const score = Number((combinedScore * maxScore).toFixed(2));

  return {
    ratcliffScore,
    winnowingScore,
    combinedScore,
    score,
  };
}
