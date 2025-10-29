import {
  generateChapter,
  ChapterGenerationParams,
} from "../services/openRouterService";
import {
  updateScript,
  addChapter,
  getScript,
  updateChapterTokensAndCost,
} from "../services/storageService";
import { Chapter } from "../services/storageService";
import { MODELS } from "../services/openRouterService";

// Helper function to estimate tokens and cost for generated content
const estimateActualTokensAndCost = (
  content: string,
  model: string,
  promptLength: number = 500
): { tokens: number; cost: number } => {
  const wordsInContent = content.trim().split(/\s+/).length;
  const outputTokens = Math.ceil(wordsInContent * 1.3); // 1.3 tokens per word
  const inputTokens = promptLength; // Estimated prompt tokens
  const totalTokens = inputTokens + outputTokens;

  const modelInfo =
    MODELS.find((m) => m.id === model) || MODELS.find((m) => m.id === "auto");

  // Calculate cost using separate input/output pricing
  const inputCost =
    (inputTokens / 1000000) * (modelInfo?.inputCostPer1MTokens || 0);
  const outputCost =
    (outputTokens / 1000000) * (modelInfo?.outputCostPer1MTokens || 0);
  const cost = inputCost + outputCost;

  return { tokens: totalTokens, cost: Math.round(cost * 10000) / 10000 }; // Round to 4 decimal places
};

// Generation state
interface GenerationState {
  isGenerating: boolean;
  isPaused: boolean;
  currentChapter: number;
  totalChapters: number;
  scriptId: string;
}

// Callback types
export type ProgressCallback = (progress: number) => void;
export type ChapterCompleteCallback = (
  chapterNumber: number,
  content: string
) => void;
export type ErrorCallback = (error: string, chapterNumber?: number) => void;
export type StatusCallback = (
  status: "generating" | "paused" | "completed" | "error"
) => void;

// Global generation state (allows for pause/resume)
let generationState: GenerationState | null = null;

// Script configuration for generation
export interface ScriptConfig {
  scriptId: string;
  topic: string;
  style: string;
  customStyle?: string;
  chapterCount: number;
  wordsPerChapter: number;
  transitionType: "smooth" | "thematic";
  specialHandling:
    | "none"
    | "intro-conclusion"
    | "intro-only"
    | "conclusion-only";
  selectedModel: string;
  apiKey: string;
}

// Generation callbacks
export interface GenerationCallbacks {
  onProgress: ProgressCallback;
  onChapterComplete: ChapterCompleteCallback;
  onError: ErrorCallback;
  onStatusChange: StatusCallback;
}

/**
 * Build a summary of previous chapters for context
 * Limits to 2000 tokens as specified
 */
const buildPreviousChaptersSummary = (chapters: Chapter[]): string => {
  if (chapters.length === 0) {
    return "";
  }

  // Sort chapters by chapter number
  const sortedChapters = [...chapters].sort(
    (a, b) => a.chapterNumber - b.chapterNumber
  );

  // Create summaries of each chapter (first 100-150 words)
  const summaries: string[] = [];
  let totalLength = 0;
  const maxLength = 2000; // Max tokens (roughly 1500 words)

  for (const chapter of sortedChapters) {
    const words = chapter.content.split(/\s+/);
    const summary =
      words.slice(0, 100).join(" ") + (words.length > 100 ? "..." : "");
    const summaryText = `Chapter ${chapter.chapterNumber}: ${summary}`;

    if (totalLength + summaryText.length > maxLength) {
      break;
    }

    summaries.push(summaryText);
    totalLength += summaryText.length;
  }

  return summaries.join("\n\n");
};

/**
 * Generate a single chapter with retry logic
 */
const generateSingleChapter = async (
  config: ScriptConfig,
  chapterNumber: number,
  previousChapters: Chapter[]
): Promise<{ content: string; error?: string }> => {
  const previousChaptersSummary =
    buildPreviousChaptersSummary(previousChapters);

  const params: ChapterGenerationParams = {
    topic: config.topic,
    style: config.customStyle || config.style,
    chapterNumber,
    totalChapters: config.chapterCount,
    wordsPerChapter: config.wordsPerChapter,
    previousChaptersSummary,
    transitionType: config.transitionType,
    specialHandling: config.specialHandling,
    model: config.selectedModel,
    apiKey: config.apiKey,
  };

  return await generateChapter(params);
};

/**
 * Main script generation function
 */
export const generateScript = async (
  config: ScriptConfig,
  callbacks: GenerationCallbacks
): Promise<void> => {
  try {
    // Initialize generation state
    generationState = {
      isGenerating: true,
      isPaused: false,
      currentChapter: 1,
      totalChapters: config.chapterCount,
      scriptId: config.scriptId,
    };

    // Update script status to generating
    updateScript(config.scriptId, { status: "generating" });
    callbacks.onStatusChange("generating");

    // Get current script to check for existing chapters
    const script = getScript(config.scriptId);
    if (!script) {
      callbacks.onError("Script not found");
      return;
    }

    // Determine starting chapter (for resume functionality)
    const existingChapters = script.chapters || [];
    const startChapter = existingChapters.length + 1;
    generationState.currentChapter = startChapter;

    // Generate chapters
    for (
      let chapterNumber = startChapter;
      chapterNumber <= config.chapterCount;
      chapterNumber++
    ) {
      // Check if generation was paused
      if (generationState.isPaused) {
        updateScript(config.scriptId, { status: "paused" });
        callbacks.onStatusChange("paused");
        return;
      }

      // Check if generation was stopped
      if (!generationState.isGenerating) {
        return;
      }

      generationState.currentChapter = chapterNumber;

      try {
        // Get updated script with latest chapters
        const currentScript = getScript(config.scriptId);
        if (!currentScript) {
          callbacks.onError("Script not found", chapterNumber);
          return;
        }

        // Generate the chapter
        callbacks.onStatusChange("generating");
        const result = await generateSingleChapter(
          config,
          chapterNumber,
          currentScript.chapters
        );

        if (result.error) {
          callbacks.onError(result.error, chapterNumber);
          updateScript(config.scriptId, { status: "error" });
          callbacks.onStatusChange("error");
          return;
        }

        if (!result.content || result.content.trim().length === 0) {
          callbacks.onError("Generated chapter is empty", chapterNumber);
          updateScript(config.scriptId, { status: "error" });
          callbacks.onStatusChange("error");
          return;
        }

        // Save the chapter with token tracking
        const { tokens, cost } = estimateActualTokensAndCost(
          result.content,
          config.selectedModel,
          500 // Estimated prompt tokens
        );

        const chapter: Chapter = {
          chapterNumber,
          content: result.content,
          generatedAt: new Date().toISOString(),
          tokensUsed: tokens,
          costIncurred: cost,
        };

        const saved = addChapter(config.scriptId, chapter);
        if (!saved) {
          callbacks.onError("Failed to save chapter", chapterNumber);
          updateScript(config.scriptId, { status: "error" });
          callbacks.onStatusChange("error");
          return;
        }

        // Update token and cost tracking
        updateChapterTokensAndCost(
          config.scriptId,
          chapterNumber,
          tokens,
          cost
        );

        // Notify completion of this chapter
        callbacks.onChapterComplete(chapterNumber, result.content);

        // Update progress
        const progress = (chapterNumber / config.chapterCount) * 100;
        callbacks.onProgress(progress);

        // Small delay to prevent overwhelming the API
        if (chapterNumber < config.chapterCount) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`Error generating chapter ${chapterNumber}:`, error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";
        callbacks.onError(
          `Chapter ${chapterNumber}: ${errorMessage}`,
          chapterNumber
        );
        updateScript(config.scriptId, { status: "error" });
        callbacks.onStatusChange("error");
        return;
      }
    }

    // Generation completed successfully
    updateScript(config.scriptId, { status: "completed" });
    callbacks.onStatusChange("completed");
    callbacks.onProgress(100);

    // Clear generation state
    generationState = null;
  } catch (error) {
    console.error("Error in generateScript:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    callbacks.onError(errorMessage);
    updateScript(config.scriptId, { status: "error" });
    callbacks.onStatusChange("error");
    generationState = null;
  }
};

/**
 * Pause the current generation
 */
export const pauseGeneration = (): boolean => {
  if (generationState && generationState.isGenerating) {
    generationState.isPaused = true;
    return true;
  }
  return false;
};

/**
 * Resume a paused generation
 */
export const resumeGeneration = async (
  config: ScriptConfig,
  callbacks: GenerationCallbacks
): Promise<void> => {
  const script = getScript(config.scriptId);
  if (!script || script.status !== "paused") {
    callbacks.onError("Cannot resume: script not found or not paused");
    return;
  }

  // Resume generation from where it left off
  await generateScript(config, callbacks);
};

/**
 * Cancel the current generation
 */
export const cancelGeneration = (): boolean => {
  if (generationState) {
    generationState.isGenerating = false;
    generationState.isPaused = false;

    // Update script status
    if (generationState.scriptId) {
      updateScript(generationState.scriptId, { status: "error" });
    }

    generationState = null;
    return true;
  }
  return false;
};

/**
 * Get current generation status
 */
export const getGenerationStatus = (): GenerationState | null => {
  return generationState ? { ...generationState } : null;
};

/**
 * Check if generation is currently active
 */
export const isGenerating = (): boolean => {
  return (
    generationState !== null &&
    generationState.isGenerating &&
    !generationState.isPaused
  );
};

/**
 * Retry generating a specific chapter
 */
export const retryChapter = async (
  config: ScriptConfig,
  chapterNumber: number,
  callbacks: GenerationCallbacks
): Promise<void> => {
  try {
    const script = getScript(config.scriptId);
    if (!script) {
      callbacks.onError("Script not found");
      return;
    }

    // Get previous chapters (excluding the one we're retrying)
    const previousChapters = script.chapters.filter(
      (c) => c.chapterNumber < chapterNumber
    );

    // Generate the chapter
    const result = await generateSingleChapter(
      config,
      chapterNumber,
      previousChapters
    );

    if (result.error) {
      callbacks.onError(result.error, chapterNumber);
      return;
    }

    if (!result.content || result.content.trim().length === 0) {
      callbacks.onError("Generated chapter is empty", chapterNumber);
      return;
    }

    // Save the chapter with token tracking
    const { tokens, cost } = estimateActualTokensAndCost(
      result.content,
      config.selectedModel,
      500 // Estimated prompt tokens
    );

    const chapter: Chapter = {
      chapterNumber,
      content: result.content,
      generatedAt: new Date().toISOString(),
      tokensUsed: tokens,
      costIncurred: cost,
    };

    const saved = addChapter(config.scriptId, chapter);
    if (!saved) {
      callbacks.onError("Failed to save chapter", chapterNumber);
      return;
    }

    // Update token and cost tracking
    updateChapterTokensAndCost(config.scriptId, chapterNumber, tokens, cost);

    // Notify completion
    callbacks.onChapterComplete(chapterNumber, result.content);
  } catch (error) {
    console.error(`Error retrying chapter ${chapterNumber}:`, error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    callbacks.onError(`Retry failed: ${errorMessage}`, chapterNumber);
  }
};

/**
 * Validate script configuration before generation
 */
export const validateScriptConfig = (
  config: ScriptConfig
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!config.scriptId) {
    errors.push("Script ID is required");
  }

  if (!config.topic || config.topic.trim().length === 0) {
    errors.push("Topic is required");
  }

  if (!config.style || config.style.trim().length === 0) {
    errors.push("Style is required");
  }

  if (
    !Number.isInteger(config.chapterCount) ||
    config.chapterCount < 1 ||
    config.chapterCount > 100
  ) {
    errors.push("Chapter count must be between 1 and 100");
  }

  if (
    !Number.isInteger(config.wordsPerChapter) ||
    config.wordsPerChapter < 100 ||
    config.wordsPerChapter > 3000
  ) {
    errors.push("Words per chapter must be between 100 and 3000");
  }

  if (!config.apiKey || config.apiKey.trim().length === 0) {
    errors.push("API key is required");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};
