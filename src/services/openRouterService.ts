import axios from "axios";

// Utility function to add delay between API calls
const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

// Model definitions
export interface Model {
  id: string;
  name: string;
  inputCostPer1MTokens: number;
  outputCostPer1MTokens: number;
  bestFor: string;
  recommended?: boolean;
}

export const MODELS: Model[] = [
  {
    id: "google/gemini-2.0-flash-exp:free",
    name: "Gemini 2.0 Flash Experimental",
    inputCostPer1MTokens: 0.0,
    outputCostPer1MTokens: 0.0,
    bestFor: "Free experimental model with latest features",
    recommended: true,
  },
  {
    id: "google/gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash Lite",
    inputCostPer1MTokens: 0.1,
    outputCostPer1MTokens: 0.4,
    bestFor: "Fast and lightweight processing",
  },
  {
    id: "google/gemini-2.5-flash-preview-09-2025",
    name: "Gemini 2.5 Flash Preview 09-2025",
    inputCostPer1MTokens: 0.3,
    outputCostPer1MTokens: 2.5,
    bestFor: "Latest preview features and capabilities",
  },
  {
    id: "openai/gpt-4.1-mini",
    name: "GPT-4.1 Mini",
    inputCostPer1MTokens: 0.4,
    outputCostPer1MTokens: 1.6,
    bestFor: "Compact yet powerful generation",
  },
  {
    id: "anthropic/claude-sonnet-4.5",
    name: "Claude Sonnet 4.5",
    inputCostPer1MTokens: 3.0,
    outputCostPer1MTokens: 15.0,
    bestFor: "Advanced reasoning and analysis",
  },
  {
    id: "anthropic/claude-3.7-sonnet",
    name: "Claude 3.7 Sonnet",
    inputCostPer1MTokens: 3.0,
    outputCostPer1MTokens: 15.0,
    bestFor: "Balanced quality and speed",
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Claude 3.5 Sonnet",
    inputCostPer1MTokens: 3.0,
    outputCostPer1MTokens: 15.0,
    bestFor: "Balanced quality and speed",
  },
];

// API Configuration
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

// Chapter generation parameters
export interface ChapterGenerationParams {
  topic: string;
  style: string;
  chapterNumber: number;
  totalChapters: number;
  wordsPerChapter: number;
  previousChaptersSummary?: string;
  transitionType: "smooth" | "thematic";
  specialHandling:
    | "none"
    | "intro-conclusion"
    | "intro-only"
    | "conclusion-only";
  model: string;
  apiKey: string;
}

// API Response types
interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  max_tokens?: number;
  temperature?: number;
}

interface OpenRouterChoice {
  message: {
    content: string;
  };
  finish_reason: string;
}

interface OpenRouterResponse {
  choices: OpenRouterChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Get available models
export const getModels = (): Model[] => {
  return MODELS;
};

// Build the prompt for chapter generation
const buildChapterPrompt = (params: ChapterGenerationParams): string => {
  const {
    topic,
    style,
    chapterNumber,
    totalChapters,
    wordsPerChapter,
    previousChaptersSummary,
    transitionType,
    specialHandling,
  } = params;

  let prompt = `You are writing Chapter ${chapterNumber} of ${totalChapters} for a ${style} style YouTube script about: ${topic}.

Target length: ${wordsPerChapter} words.`;

  // Add previous chapters context if available
  if (previousChaptersSummary && previousChaptersSummary.trim()) {
    prompt += `

Previous chapters covered:
${previousChaptersSummary}`;
  }

  // Add transition guidance
  if (transitionType === "smooth") {
    prompt += `

Create a smooth narrative transition from the previous content.`;
  } else {
    prompt += `

Maintain thematic continuity with previous chapters.`;
  }

  // Add special handling for intro/conclusion
  if (specialHandling === "intro-only" && chapterNumber === 1) {
    prompt += `

This is the introduction. Create a compelling hook and introduce the topic.`;
  }

  if (
    specialHandling === "conclusion-only" &&
    chapterNumber === totalChapters
  ) {
    prompt += `

This is the conclusion. Summarize key points and provide a strong closing.`;
  }

  if (specialHandling === "intro-conclusion") {
    if (chapterNumber === 1) {
      prompt += `

This is the introduction. Create a compelling hook and introduce the topic.`;
    }
    if (chapterNumber === totalChapters) {
      prompt += `

This is the conclusion. Summarize key points and provide a strong closing.`;
    }
  }

  prompt += `

Write Chapter ${chapterNumber} now. Be engaging, factually accurate, and maintain a consistent tone. Write ONLY the script content, no meta-commentary.`;

  return prompt;
};

// Generate a single chapter
export const generateChapter = async (
  params: ChapterGenerationParams
): Promise<{ content: string; error?: string }> => {
  try {
    // Validate API key
    if (!params.apiKey || params.apiKey.trim().length === 0) {
      return { content: "", error: "API key is required" };
    }

    // Determine the actual model to use
    let modelId = params.model;
    if (params.model === "auto") {
      modelId = "google/gemini-2.0-flash-exp:free";
    }

    // Build the prompt
    const prompt = buildChapterPrompt(params);

    // Prepare the API request
    const requestBody: OpenRouterRequest = {
      model: modelId,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: Math.ceil(params.wordsPerChapter * 1.5), // Allow some buffer for longer responses
      temperature: 0.7,
    };

    // Add delay to prevent rate limiting
    await delay(3000); // 3 second delay

    // Make the API call
    const response = await axios.post<OpenRouterResponse>(
      OPENROUTER_API_URL,
      requestBody,
      {
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "Sporadic - YouTube Script Generator",
        },
        timeout: 60000, // 60 seconds timeout
      }
    );

    // Extract the generated content
    if (response.data.choices && response.data.choices.length > 0) {
      const content = response.data.choices[0].message.content;
      if (content && content.trim()) {
        return { content: content.trim() };
      } else {
        return { content: "", error: "Empty response from API" };
      }
    } else {
      return { content: "", error: "No content generated" };
    }
  } catch (error) {
    console.error("Error generating chapter:", error);

    // Handle different types of errors
    if (axios.isAxiosError(error)) {
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        switch (status) {
          case 401:
            return { content: "", error: "Invalid API key" };
          case 402:
            return { content: "", error: "Insufficient credits" };
          case 429:
            return {
              content: "",
              error: "Rate limit exceeded. Please try again later.",
            };
          case 500:
            return {
              content: "",
              error: "Server error. Please try again later.",
            };
          default:
            return {
              content: "",
              error: `API error: ${data?.error?.message || error.message}`,
            };
        }
      } else if (error.code === "ECONNABORTED") {
        return { content: "", error: "Request timeout. Please try again." };
      } else {
        return {
          content: "",
          error: "Network error. Please check your connection.",
        };
      }
    }

    return { content: "", error: "An unexpected error occurred" };
  }
};

// Generate YouTube metadata
export const generateYouTubeMetadata = async (
  scriptContent: string,
  topic: string,
  apiKey: string
): Promise<{ description?: string; tags?: string; error?: string }> => {
  try {
    if (!apiKey || apiKey.trim().length === 0) {
      return { error: "API key is required" };
    }

    // Truncate script content to first 3000 characters as specified
    const truncatedContent = scriptContent.substring(0, 3000);

    const prompt = `Based on this YouTube script about ${topic}, generate:

1. A compelling YouTube description (200-300 words) that:
   - Hooks viewers in the first 2 lines
   - Summarizes the content
   - Includes relevant keywords naturally
   - Ends with a call-to-action

2. 15-20 relevant YouTube tags (comma-separated) that cover:
   - Main topic
   - Subtopics mentioned
   - Related search terms
   - Broader category terms

Script content:
${truncatedContent}

Format your response as:
DESCRIPTION:
[description here]

TAGS:
[tag1, tag2, tag3, ...]`;

    const requestBody: OpenRouterRequest = {
      model: "google/gemini-2.0-flash-exp:free",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 1000,
      temperature: 0.7,
    };

    // Add delay to prevent rate limiting
    await delay(3000); // 3 second delay

    const response = await axios.post<OpenRouterResponse>(
      OPENROUTER_API_URL,
      requestBody,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "Sporadic - YouTube Script Generator",
        },
        timeout: 30000,
      }
    );

    if (response.data.choices && response.data.choices.length > 0) {
      const content = response.data.choices[0].message.content;

      // Parse the response to extract description and tags
      const descriptionMatch = content.match(
        /DESCRIPTION:\s*([\s\S]*?)(?=TAGS:|$)/i
      );
      const tagsMatch = content.match(/TAGS:\s*(.*?)$/im);

      const description = descriptionMatch ? descriptionMatch[1].trim() : "";
      const tags = tagsMatch ? tagsMatch[1].trim() : "";

      return { description, tags };
    } else {
      return { error: "No metadata generated" };
    }
  } catch (error) {
    console.error("Error generating YouTube metadata:", error);

    if (axios.isAxiosError(error)) {
      if (error.response) {
        const status = error.response.status;
        switch (status) {
          case 401:
            return { error: "Invalid API key" };
          case 402:
            return { error: "Insufficient credits" };
          case 429:
            return { error: "Rate limit exceeded. Please try again later." };
          default:
            return {
              error: `API error: ${
                error.response.data?.error?.message || error.message
              }`,
            };
        }
      }
      return { error: "Network error. Please check your connection." };
    }

    return { error: "An unexpected error occurred" };
  }
};

// Test API key validity
export const testApiKey = async (
  apiKey: string
): Promise<{ valid: boolean; error?: string }> => {
  try {
    // Add delay to prevent rate limiting
    await delay(3000); // 3 second delay

    await axios.post<OpenRouterResponse>(
      OPENROUTER_API_URL,
      {
        model: "google/gemini-2.0-flash-exp:free",
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 10,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "Sporadic - YouTube Script Generator",
        },
        timeout: 10000,
      }
    );

    return { valid: true };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return { valid: false, error: "Invalid API key" };
    }
    // If it's any other error, we'll assume the key might be valid but there's another issue
    return { valid: true };
  }
};
