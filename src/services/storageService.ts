// Type definitions for the data structure
export interface Category {
  id: string;
  name: string;
}

export interface Chapter {
  chapterNumber: number;
  content: string;
  generatedAt: string;
  tokensUsed?: number;
  costIncurred?: number;
}

export interface Script {
  id: string;
  name: string;
  categoryId: string;
  topic: string;
  style: string;
  customStyle: string | null;
  chapterCount: number;
  wordsPerChapter: number;
  transitionType: "smooth" | "thematic";
  specialHandling:
    | "none"
    | "intro-conclusion"
    | "intro-only"
    | "conclusion-only";
  selectedModel: string;
  status: "generating" | "paused" | "error" | "completed";
  createdAt: string;
  chapters: Chapter[];
  totalCost: number;
  totalTokens?: number;
  youtubeDescription: string | null;
  youtubeTags: string | null;
  youtubeMetadataCost?: number;
  youtubeMetadataTokens?: number;
}

export interface StorageData {
  categories: Category[];
  scripts: Script[];
  analytics?: {
    totalTokensUsed: number;
    totalCostIncurred: number;
    lastUpdated: string;
  };
}

const STORAGE_KEY = "sporadic_data";

// Default data structure
const defaultData: StorageData = {
  categories: [
    { id: "cat_1", name: "World War History" },
    { id: "cat_2", name: "Technology" },
  ],
  scripts: [],
  analytics: {
    totalTokensUsed: 0,
    totalCostIncurred: 0,
    lastUpdated: new Date().toISOString(),
  },
};

// Helper function to get data from localStorage
const getData = (): StorageData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return defaultData;
  } catch (error) {
    console.error("Error reading from localStorage:", error);
    return defaultData;
  }
};

// Helper function to save data to localStorage
const saveData = (data: StorageData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Error saving to localStorage:", error);
  }
};

// Generate unique ID
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Category management functions
export const getCategories = (): Category[] => {
  const data = getData();
  return data.categories;
};

export const addCategory = (name: string): Category => {
  const data = getData();
  const newCategory: Category = {
    id: `cat_${generateId()}`,
    name: name.trim(),
  };

  data.categories.push(newCategory);
  saveData(data);
  return newCategory;
};

export const deleteCategory = (
  id: string
): { success: boolean; message?: string } => {
  const data = getData();

  // Check if any scripts exist in this category
  const scriptsInCategory = data.scripts.filter(
    (script) => script.categoryId === id
  );
  if (scriptsInCategory.length > 0) {
    return {
      success: false,
      message: `Cannot delete category. ${scriptsInCategory.length} script(s) are still using this category.`,
    };
  }

  data.categories = data.categories.filter((category) => category.id !== id);
  saveData(data);
  return { success: true };
};

// Script management functions
export const getScripts = (categoryId?: string): Script[] => {
  const data = getData();
  if (categoryId) {
    return data.scripts.filter((script) => script.categoryId === categoryId);
  }
  return data.scripts;
};

export const getScript = (id: string): Script | null => {
  const data = getData();
  return data.scripts.find((script) => script.id === id) || null;
};

export const addScript = (
  scriptData: Omit<
    Script,
    | "id"
    | "createdAt"
    | "chapters"
    | "totalCost"
    | "youtubeDescription"
    | "youtubeTags"
  >
): Script => {
  const data = getData();
  const newScript: Script = {
    ...scriptData,
    id: `script_${generateId()}`,
    createdAt: new Date().toISOString(),
    chapters: [],
    totalCost: 0,
    youtubeDescription: null,
    youtubeTags: null,
  };

  data.scripts.push(newScript);
  saveData(data);
  return newScript;
};

export const updateScript = (
  id: string,
  updates: Partial<Script>
): Script | null => {
  const data = getData();
  const scriptIndex = data.scripts.findIndex((script) => script.id === id);

  if (scriptIndex === -1) {
    return null;
  }

  data.scripts[scriptIndex] = { ...data.scripts[scriptIndex], ...updates };
  saveData(data);
  return data.scripts[scriptIndex];
};

export const deleteScript = (id: string): boolean => {
  const data = getData();
  const initialLength = data.scripts.length;
  data.scripts = data.scripts.filter((script) => script.id !== id);

  if (data.scripts.length < initialLength) {
    saveData(data);
    return true;
  }
  return false;
};

export const moveScriptToCategory = (
  scriptId: string,
  newCategoryId: string
): Script | null => {
  const data = getData();
  const script = data.scripts.find((s) => s.id === scriptId);

  if (!script) {
    return null;
  }

  // Verify the category exists
  const categoryExists = data.categories.some(
    (cat) => cat.id === newCategoryId
  );
  if (!categoryExists) {
    return null;
  }

  script.categoryId = newCategoryId;
  saveData(data);
  return script;
};

// Chapter management functions
export const addChapter = (scriptId: string, chapter: Chapter): boolean => {
  const data = getData();
  const script = data.scripts.find((s) => s.id === scriptId);

  if (!script) {
    return false;
  }

  // Check if chapter already exists and replace it, or add new one
  const existingChapterIndex = script.chapters.findIndex(
    (c) => c.chapterNumber === chapter.chapterNumber
  );
  if (existingChapterIndex >= 0) {
    script.chapters[existingChapterIndex] = chapter;
  } else {
    script.chapters.push(chapter);
    // Sort chapters by chapter number
    script.chapters.sort((a, b) => a.chapterNumber - b.chapterNumber);
  }

  saveData(data);
  return true;
};

// Utility functions
export const getCategoryName = (categoryId: string): string => {
  const data = getData();
  const category = data.categories.find((cat) => cat.id === categoryId);
  return category ? category.name : "Unknown Category";
};

export const initializeStorage = (): void => {
  const data = getData();
  if (!localStorage.getItem(STORAGE_KEY)) {
    saveData(data);
  }
};

// Debug function to clear all data (useful during development)
export const clearAllData = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

// Export data for backup
export const exportData = (): string => {
  const data = getData();
  return JSON.stringify(data, null, 2);
};

// Import data from backup
export const importData = (jsonData: string): boolean => {
  try {
    const data = JSON.parse(jsonData) as StorageData;
    // Basic validation
    if (
      data.categories &&
      data.scripts &&
      Array.isArray(data.categories) &&
      Array.isArray(data.scripts)
    ) {
      saveData(data);
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error importing data:", error);
    return false;
  }
};

// Analytics and tracking functions
export interface UsageStats {
  totalTokensUsed: number;
  totalCostIncurred: number;
  scriptCount: number;
  categoryStats: Array<{
    categoryId: string;
    categoryName: string;
    scriptCount: number;
    totalTokens: number;
    totalCost: number;
  }>;
  scriptStats: Array<{
    scriptId: string;
    scriptName: string;
    categoryName: string;
    totalTokens: number;
    totalCost: number;
    chapterCount: number;
    completedChapters: number;
    status: string;
    createdAt: string;
  }>;
  lastUpdated: string;
}

export const updateScriptTokensAndCost = (
  scriptId: string,
  tokensUsed: number,
  costIncurred: number
): void => {
  const data = getData();
  const script = data.scripts.find((s) => s.id === scriptId);

  if (script) {
    script.totalTokens = (script.totalTokens || 0) + tokensUsed;
    script.totalCost += costIncurred;

    // Update global analytics
    if (!data.analytics) {
      data.analytics = {
        totalTokensUsed: 0,
        totalCostIncurred: 0,
        lastUpdated: new Date().toISOString(),
      };
    }

    data.analytics.totalTokensUsed += tokensUsed;
    data.analytics.totalCostIncurred += costIncurred;
    data.analytics.lastUpdated = new Date().toISOString();

    saveData(data);
  }
};

export const updateChapterTokensAndCost = (
  scriptId: string,
  chapterNumber: number,
  tokensUsed: number,
  costIncurred: number
): void => {
  const data = getData();
  const script = data.scripts.find((s) => s.id === scriptId);

  if (script) {
    const chapter = script.chapters.find(
      (c) => c.chapterNumber === chapterNumber
    );
    if (chapter) {
      chapter.tokensUsed = tokensUsed;
      chapter.costIncurred = costIncurred;

      // Recalculate script totals
      script.totalTokens =
        script.chapters.reduce((sum, ch) => sum + (ch.tokensUsed || 0), 0) +
        (script.youtubeMetadataTokens || 0);
      script.totalCost =
        script.chapters.reduce((sum, ch) => sum + (ch.costIncurred || 0), 0) +
        (script.youtubeMetadataCost || 0);

      saveData(data);
    }
  }
};

export const updateYouTubeMetadataTokensAndCost = (
  scriptId: string,
  tokensUsed: number,
  costIncurred: number
): void => {
  const data = getData();
  const script = data.scripts.find((s) => s.id === scriptId);

  if (script) {
    script.youtubeMetadataTokens = tokensUsed;
    script.youtubeMetadataCost = costIncurred;

    // Recalculate script totals
    script.totalTokens = (script.totalTokens || 0) + tokensUsed;
    script.totalCost += costIncurred;

    // Update global analytics
    if (!data.analytics) {
      data.analytics = {
        totalTokensUsed: 0,
        totalCostIncurred: 0,
        lastUpdated: new Date().toISOString(),
      };
    }

    data.analytics.totalTokensUsed += tokensUsed;
    data.analytics.totalCostIncurred += costIncurred;
    data.analytics.lastUpdated = new Date().toISOString();

    saveData(data);
  }
};

export const getUsageStats = (): UsageStats => {
  const data = getData();
  const categories = data.categories;
  const scripts = data.scripts;

  // Calculate category stats
  const categoryStats = categories.map((category) => {
    const categoryScripts = scripts.filter(
      (script) => script.categoryId === category.id
    );
    const totalTokens = categoryScripts.reduce(
      (sum, script) => sum + (script.totalTokens || 0),
      0
    );
    const totalCost = categoryScripts.reduce(
      (sum, script) => sum + script.totalCost,
      0
    );

    return {
      categoryId: category.id,
      categoryName: category.name,
      scriptCount: categoryScripts.length,
      totalTokens,
      totalCost,
    };
  });

  // Calculate script stats
  const scriptStats = scripts.map((script) => {
    const category = categories.find((cat) => cat.id === script.categoryId);
    return {
      scriptId: script.id,
      scriptName: script.name,
      categoryName: category?.name || "Unknown Category",
      totalTokens: script.totalTokens || 0,
      totalCost: script.totalCost,
      chapterCount: script.chapterCount,
      completedChapters: script.chapters.length,
      status: script.status,
      createdAt: script.createdAt,
    };
  });

  // Calculate totals
  const totalTokensUsed = scripts.reduce(
    (sum, script) => sum + (script.totalTokens || 0),
    0
  );
  const totalCostIncurred = scripts.reduce(
    (sum, script) => sum + script.totalCost,
    0
  );

  return {
    totalTokensUsed,
    totalCostIncurred,
    scriptCount: scripts.length,
    categoryStats,
    scriptStats,
    lastUpdated: data.analytics?.lastUpdated || new Date().toISOString(),
  };
};

export const resetAnalytics = (): void => {
  const data = getData();

  // Reset all script analytics
  data.scripts.forEach((script) => {
    script.totalTokens = 0;
    script.totalCost = 0;
    script.youtubeMetadataTokens = 0;
    script.youtubeMetadataCost = 0;
    script.chapters.forEach((chapter) => {
      chapter.tokensUsed = 0;
      chapter.costIncurred = 0;
    });
  });

  // Reset global analytics
  data.analytics = {
    totalTokensUsed: 0,
    totalCostIncurred: 0,
    lastUpdated: new Date().toISOString(),
  };

  saveData(data);
};
