import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  getCategories,
  addCategory,
  addScript,
  initializeStorage,
} from "../services/storageService";
import { getModels } from "../services/openRouterService";
import {
  estimateCost,
  formatCost,
  formatTokens,
  validateEstimationParams,
} from "../utils/costEstimator";
import { Category } from "../services/storageService";

const ScriptGenerator: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [showCostModal, setShowCostModal] = useState(false);
  const [costEstimate, setCostEstimate] = useState<any>(null);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    name: "Script A",
    categoryId: "",
    topic: "",
    style: "Documentary",
    customStyle: "",
    chapterCount: 10,
    wordsPerChapter: 500,
    transitionType: "smooth" as "smooth" | "thematic",
    specialHandling: "none" as
      | "none"
      | "intro-conclusion"
      | "intro-only"
      | "conclusion-only",
    selectedModel: "auto",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    initializeStorage();
    const cats = getCategories();
    setCategories(cats);
    if (cats.length > 0) {
      setFormData((prev) => ({ ...prev, categoryId: cats[0].id }));
    }
  }, []);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Script name is required";
    }

    if (!formData.categoryId) {
      newErrors.categoryId = "Please select a category";
    }

    if (!formData.topic.trim()) {
      newErrors.topic = "Topic is required";
    }

    if (formData.style === "Custom" && !formData.customStyle.trim()) {
      newErrors.customStyle = "Custom style description is required";
    }

    const validation = validateEstimationParams(
      formData.chapterCount,
      formData.wordsPerChapter
    );
    if (!validation.valid) {
      validation.errors.forEach((error) => {
        if (error.includes("chapter")) {
          newErrors.chapterCount = error;
        } else {
          newErrors.wordsPerChapter = error;
        }
      });
    }

    // Check if API key exists
    const apiKey = localStorage.getItem("sporadic_api_key");
    if (!apiKey) {
      newErrors.apiKey = "Please set your OpenRouter API key in Settings";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEstimateCost = () => {
    if (!validateForm()) {
      return;
    }

    const estimate = estimateCost(
      formData.chapterCount,
      formData.wordsPerChapter,
      formData.selectedModel
    );
    setCostEstimate(estimate);
    setShowCostModal(true);
  };

  const handleCreateCategory = () => {
    if (newCategoryName.trim()) {
      const newCategory = addCategory(newCategoryName.trim());
      setCategories(getCategories());
      setFormData((prev) => ({ ...prev, categoryId: newCategory.id }));
      setNewCategoryName("");
      setShowNewCategoryInput(false);
    }
  };

  const handleConfirmGeneration = () => {
    const apiKey = localStorage.getItem("sporadic_api_key");
    if (!apiKey) {
      setErrors({ apiKey: "Please set your API key in Settings" });
      return;
    }

    // Create the script
    const scriptData = {
      name: formData.name,
      categoryId: formData.categoryId,
      topic: formData.topic,
      style:
        formData.style === "Custom" ? formData.customStyle : formData.style,
      customStyle: formData.style === "Custom" ? formData.customStyle : null,
      chapterCount: formData.chapterCount,
      wordsPerChapter: formData.wordsPerChapter,
      transitionType: formData.transitionType,
      specialHandling: formData.specialHandling,
      selectedModel: formData.selectedModel,
      status: "generating" as const,
    };

    const newScript = addScript(scriptData);
    setShowCostModal(false);
    navigate(`/generate/${newScript.id}`);
  };

  const styles = ["Documentary", "Educational", "Custom"];
  const transitionTypes = [
    { value: "smooth", label: "Smooth Transitions" },
    { value: "thematic", label: "Thematic Continuity" },
  ];
  const specialHandlingOptions = [
    { value: "none", label: "None" },
    { value: "intro-conclusion", label: "Add Intro & Conclusion" },
    { value: "intro-only", label: "Add Intro Only" },
    { value: "conclusion-only", label: "Add Conclusion Only" },
  ];

  const models = getModels();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Create New Script
          </h1>
          <Link
            to="/"
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* API Key Error */}
        {errors.apiKey && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 font-medium">{errors.apiKey}</p>
            <Link to="/settings" className="text-red-600 underline">
              Go to Settings
            </Link>
          </div>
        )}

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Script Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Script Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.name ? "border-red-300" : "border-gray-300"
                }`}
                placeholder="Enter script name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <div className="flex gap-2">
                <select
                  value={formData.categoryId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      categoryId: e.target.value,
                    }))
                  }
                  className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.categoryId ? "border-red-300" : "border-gray-300"
                  }`}
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewCategoryInput(true)}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                >
                  +
                </button>
              </div>
              {showNewCategoryInput && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyPress={(e) =>
                      e.key === "Enter" && handleCreateCategory()
                    }
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCategoryInput(false);
                      setNewCategoryName("");
                    }}
                    className="px-3 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-md transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
              {errors.categoryId && (
                <p className="mt-1 text-sm text-red-600">{errors.categoryId}</p>
              )}
            </div>
          </div>

          {/* Topic */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Topic
            </label>
            <textarea
              value={formData.topic}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, topic: e.target.value }))
              }
              rows={3}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.topic ? "border-red-300" : "border-gray-300"
              }`}
              placeholder="Describe the topic for your script..."
            />
            {errors.topic && (
              <p className="mt-1 text-sm text-red-600">{errors.topic}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {/* Script Style */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Script Style
              </label>
              <select
                value={formData.style}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, style: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {styles.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
              {formData.style === "Custom" && (
                <input
                  type="text"
                  value={formData.customStyle}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      customStyle: e.target.value,
                    }))
                  }
                  placeholder="Describe your custom style..."
                  className={`w-full px-3 py-2 border rounded-md mt-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.customStyle ? "border-red-300" : "border-gray-300"
                  }`}
                />
              )}
              {errors.customStyle && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.customStyle}
                </p>
              )}
            </div>

            {/* Model Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                AI Model
              </label>
              <select
                value={formData.selectedModel}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    selectedModel: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} - ${model.inputCostPer1MTokens}/$
                    {model.outputCostPer1MTokens} per 1M tokens
                    {model.recommended ? " ⭐" : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                {models.find((m) => m.id === formData.selectedModel)?.bestFor}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {/* Chapter Count */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Chapters
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={formData.chapterCount}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    chapterCount: parseInt(e.target.value) || 1,
                  }))
                }
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.chapterCount ? "border-red-300" : "border-gray-300"
                }`}
              />
              {errors.chapterCount && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.chapterCount}
                </p>
              )}
            </div>

            {/* Words Per Chapter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Words Per Chapter
              </label>
              <input
                type="number"
                min="100"
                max="3000"
                value={formData.wordsPerChapter}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    wordsPerChapter: parseInt(e.target.value) || 100,
                  }))
                }
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.wordsPerChapter ? "border-red-300" : "border-gray-300"
                }`}
              />
              {errors.wordsPerChapter && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.wordsPerChapter}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {/* Transition Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Transition Type
              </label>
              <select
                value={formData.transitionType}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    transitionType: e.target.value as "smooth" | "thematic",
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {transitionTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Special Handling */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Special Handling
              </label>
              <select
                value={formData.specialHandling}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    specialHandling: e.target.value as any,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {specialHandlingOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-8">
            <button
              onClick={handleEstimateCost}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors"
            >
              Estimate Cost & Generate
            </button>
          </div>
        </div>
      </div>

      {/* Cost Estimation Modal */}
      {showCostModal && costEstimate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Cost Estimation</h3>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Estimated Tokens:</span>
                <span className="font-medium">
                  {formatTokens(costEstimate.estimatedTokens)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Estimated Cost:</span>
                <span className="font-bold text-lg text-blue-600">
                  {formatCost(costEstimate.estimatedCost)}
                </span>
              </div>
              <div className="text-sm text-gray-500 bg-gray-50 p-3 rounded">
                <p>
                  <strong>Breakdown:</strong>
                </p>
                <p>
                  • {costEstimate.breakdown.chapterCount} chapters ×{" "}
                  {costEstimate.breakdown.totalTokensPerChapter} tokens
                </p>
                <p>• +20% overhead for context building</p>
                <p>
                  • Using{" "}
                  {models.find((m) => m.id === formData.selectedModel)?.name}
                </p>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-6">
              <p className="text-yellow-800 text-sm">
                <strong>Warning:</strong> This will use your OpenRouter API
                credits. Make sure you have sufficient balance.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleConfirmGeneration}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded transition-colors"
              >
                Confirm & Generate
              </button>
              <button
                onClick={() => setShowCostModal(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScriptGenerator;
