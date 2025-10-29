import { MODELS, Model } from "../services/openRouterService";

// Cost estimation result
export interface CostEstimate {
  estimatedTokens: number;
  estimatedCost: number;
  breakdown: {
    inputTokensPerChapter: number;
    outputTokensPerChapter: number;
    totalTokensPerChapter: number;
    chapterCount: number;
    baseTokens: number;
    overheadTokens: number;
    finalTokens: number;
    inputCostPer1MTokens: number;
    outputCostPer1MTokens: number;
  };
}

/**
 * Estimates the cost of generating a script based on the parameters
 * @param chapterCount Number of chapters to generate
 * @param wordsPerChapter Target words per chapter
 * @param selectedModel The model ID to use for cost calculation
 * @returns Cost estimation with detailed breakdown
 */
export const estimateCost = (
  chapterCount: number,
  wordsPerChapter: number,
  selectedModel: string
): CostEstimate => {
  // Find the model or default to auto
  let model: Model | undefined = MODELS.find((m) => m.id === selectedModel);
  if (!model) {
    model = MODELS.find((m) => m.id === "auto") || MODELS[0];
  }

  // Constants from specification
  const WORDS_TO_TOKENS_RATIO = 1.3;
  const CONTEXT_TOKENS_PER_CHAPTER = 500; // For instructions and context
  const OVERHEAD_PERCENTAGE = 0.2; // 20% overhead for previous chapter summaries

  // Calculate tokens per chapter
  const inputTokensPerChapter =
    wordsPerChapter * WORDS_TO_TOKENS_RATIO + CONTEXT_TOKENS_PER_CHAPTER;
  const outputTokensPerChapter = wordsPerChapter * WORDS_TO_TOKENS_RATIO;
  const totalTokensPerChapter = inputTokensPerChapter + outputTokensPerChapter;

  // Calculate base tokens for all chapters
  const baseTokens = totalTokensPerChapter * chapterCount;

  // Add overhead for context building (previous chapter summaries)
  const overheadTokens = baseTokens * OVERHEAD_PERCENTAGE;
  const finalTokens = Math.ceil(baseTokens + overheadTokens);

  // Calculate total input and output tokens
  const totalInputTokens = Math.ceil(
    inputTokensPerChapter * chapterCount + overheadTokens
  );
  const totalOutputTokens = Math.ceil(outputTokensPerChapter * chapterCount);

  // Calculate cost using separate input/output pricing
  const inputCost = (totalInputTokens / 1000000) * model.inputCostPer1MTokens;
  const outputCost =
    (totalOutputTokens / 1000000) * model.outputCostPer1MTokens;
  const estimatedCost = inputCost + outputCost;

  return {
    estimatedTokens: finalTokens,
    estimatedCost: Math.round(estimatedCost * 100) / 100, // Round to 2 decimal places
    breakdown: {
      inputTokensPerChapter: Math.ceil(inputTokensPerChapter),
      outputTokensPerChapter: Math.ceil(outputTokensPerChapter),
      totalTokensPerChapter: Math.ceil(totalTokensPerChapter),
      chapterCount,
      baseTokens: Math.ceil(baseTokens),
      overheadTokens: Math.ceil(overheadTokens),
      finalTokens,
      inputCostPer1MTokens: model.inputCostPer1MTokens,
      outputCostPer1MTokens: model.outputCostPer1MTokens,
    },
  };
};

/**
 * Formats a cost value for display
 * @param cost The cost in dollars
 * @returns Formatted cost string
 */
export const formatCost = (cost: number): string => {
  if (cost < 0.01) {
    return "<$0.01";
  }
  return `$${cost.toFixed(2)}`;
};

/**
 * Formats a token count for display
 * @param tokens The number of tokens
 * @returns Formatted token string
 */
export const formatTokens = (tokens: number): string => {
  if (tokens < 1000) {
    return `${tokens} tokens`;
  } else if (tokens < 1000000) {
    return `${(tokens / 1000).toFixed(1)}K tokens`;
  } else {
    return `${(tokens / 1000000).toFixed(1)}M tokens`;
  }
};

/**
 * Gets a cost estimate for multiple models for comparison
 * @param chapterCount Number of chapters
 * @param wordsPerChapter Words per chapter
 * @returns Array of cost estimates for each model
 */
export const getModelComparison = (
  chapterCount: number,
  wordsPerChapter: number
): Array<{ model: Model; estimate: CostEstimate }> => {
  return MODELS.map((model) => ({
    model,
    estimate: estimateCost(chapterCount, wordsPerChapter, model.id),
  })).sort((a, b) => a.estimate.estimatedCost - b.estimate.estimatedCost);
};

/**
 * Validates input parameters for cost estimation
 * @param chapterCount Number of chapters
 * @param wordsPerChapter Words per chapter
 * @returns Validation result
 */
export const validateEstimationParams = (
  chapterCount: number,
  wordsPerChapter: number
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!Number.isInteger(chapterCount) || chapterCount < 1) {
    errors.push("Chapter count must be a positive integer");
  }

  if (chapterCount > 100) {
    errors.push("Chapter count cannot exceed 100");
  }

  if (!Number.isInteger(wordsPerChapter) || wordsPerChapter < 100) {
    errors.push("Words per chapter must be at least 100");
  }

  if (wordsPerChapter > 3000) {
    errors.push("Words per chapter cannot exceed 3000");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Calculates the cost per word for a given configuration
 * @param chapterCount Number of chapters
 * @param wordsPerChapter Words per chapter
 * @param selectedModel Model ID
 * @returns Cost per word
 */
export const getCostPerWord = (
  chapterCount: number,
  wordsPerChapter: number,
  selectedModel: string
): number => {
  const estimate = estimateCost(chapterCount, wordsPerChapter, selectedModel);
  const totalWords = chapterCount * wordsPerChapter;
  return totalWords > 0 ? estimate.estimatedCost / totalWords : 0;
};

/**
 * Estimates the cost for just generating YouTube metadata
 * @returns Cost estimate for metadata generation
 */
export const estimateMetadataCost = (): CostEstimate => {
  const model =
    MODELS.find((m) => m.id === "google/gemini-2.0-flash-exp:free") ||
    MODELS[0];

  // For metadata generation:
  // Input: ~3000 chars of script + prompt (~500 tokens total)
  // Output: ~300 words description + 20 tags (~400 tokens)
  const inputTokens = 500;
  const outputTokens = 400;
  const totalTokens = inputTokens + outputTokens;

  // Calculate cost using separate input/output pricing
  const inputCost = (inputTokens / 1000000) * model.inputCostPer1MTokens;
  const outputCost = (outputTokens / 1000000) * model.outputCostPer1MTokens;
  const cost = inputCost + outputCost;

  return {
    estimatedTokens: totalTokens,
    estimatedCost: Math.round(cost * 100) / 100,
    breakdown: {
      inputTokensPerChapter: inputTokens,
      outputTokensPerChapter: outputTokens,
      totalTokensPerChapter: totalTokens,
      chapterCount: 1,
      baseTokens: totalTokens,
      overheadTokens: 0,
      finalTokens: totalTokens,
      inputCostPer1MTokens: model.inputCostPer1MTokens,
      outputCostPer1MTokens: model.outputCostPer1MTokens,
    },
  };
};
