import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  getUsageStats,
  resetAnalytics,
  UsageStats,
} from "../services/storageService";
import { formatCost, formatTokens } from "../utils/costEstimator";

const Settings: React.FC = () => {
  const [apiKey, setApiKey] = useState("");
  const [savedKey, setSavedKey] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<"api" | "analytics">("api");

  useEffect(() => {
    // Load saved API key on component mount
    const saved = localStorage.getItem("sporadic_api_key");
    if (saved) {
      setSavedKey(saved);
    }

    // Load usage analytics
    loadAnalytics();
  }, []);

  const loadAnalytics = () => {
    const stats = getUsageStats();
    setUsageStats(stats);
  };

  const handleResetAnalytics = () => {
    resetAnalytics();
    loadAnalytics();
    setShowResetConfirm(false);
  };

  const handleSave = () => {
    if (apiKey.trim()) {
      localStorage.setItem("sporadic_api_key", apiKey.trim());
      setSavedKey(apiKey.trim());
      setApiKey("");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleClear = () => {
    localStorage.removeItem("sporadic_api_key");
    setSavedKey("");
    setApiKey("");
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 4) return key;
    return "••••••••••••••••••••••••••••••••••••••••" + key.slice(-4);
  };

  const isValidKey = (key: string) => {
    return key.length > 10; // Basic validation
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <Link
            to="/"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex">
              <button
                onClick={() => setActiveTab("api")}
                className={`px-6 py-3 text-sm font-medium border-b-2 ${
                  activeTab === "api"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                API Configuration
              </button>
              <button
                onClick={() => setActiveTab("analytics")}
                className={`px-6 py-3 text-sm font-medium border-b-2 ${
                  activeTab === "analytics"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Usage Analytics
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "api" && (
          <>
            {/* API Key Section */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                OpenRouter API Key
              </h2>

              {/* Current Key Display */}
              {savedKey && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-600 font-medium">
                        API Key Saved
                      </p>
                      <p className="text-sm text-gray-600 font-mono">
                        {maskApiKey(savedKey)}
                      </p>
                    </div>
                    <button
                      onClick={handleClear}
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Success Message */}
              {showSuccess && (
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-600 font-medium">
                    API Key saved successfully!
                  </p>
                </div>
              )}

              {/* Input Section */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="apiKey"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    {savedKey ? "Update API Key" : "Enter API Key"}
                  </label>
                  <input
                    type="password"
                    id="apiKey"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Your OpenRouter API key is stored locally and never sent to
                    our servers.
                  </p>
                </div>

                <button
                  onClick={handleSave}
                  disabled={!isValidKey(apiKey)}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-md transition-colors"
                >
                  {savedKey ? "Update API Key" : "Save API Key"}
                </button>
              </div>

              {/* Info Section */}
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="text-sm font-medium text-blue-900 mb-2">
                  How to get your API key:
                </h3>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>
                    Visit{" "}
                    <a
                      href="https://openrouter.ai"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      openrouter.ai
                    </a>
                  </li>
                  <li>Sign up or log in to your account</li>
                  <li>Go to the API Keys section</li>
                  <li>Create a new API key</li>
                  <li>Copy and paste it here</li>
                </ol>
              </div>
            </div>

            {/* Additional Settings */}
            <div className="mt-6 bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                About Sporadic
              </h2>
              <div className="text-sm text-gray-600 space-y-2">
                <p>Version: 1.0.0</p>
                <p>A YouTube script generator powered by AI</p>
                <p>All data is stored locally in your browser</p>
              </div>
            </div>
          </>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-6">
            {/* Overall Statistics */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Overall Usage Statistics
                </h2>
                <button
                  onClick={() => setShowResetConfirm(true)}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Reset All Analytics
                </button>
              </div>

              {usageStats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-blue-900 mb-1">
                      Total Tokens Used
                    </h3>
                    <p className="text-2xl font-bold text-blue-600">
                      {formatTokens(usageStats.totalTokensUsed)}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-green-900 mb-1">
                      Total Cost
                    </h3>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCost(usageStats.totalCostIncurred)}
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-purple-900 mb-1">
                      Scripts Created
                    </h3>
                    <p className="text-2xl font-bold text-purple-600">
                      {usageStats.scriptCount}
                    </p>
                  </div>
                </div>
              )}

              {usageStats && (
                <p className="text-xs text-gray-500 mt-4">
                  Last updated:{" "}
                  {new Date(usageStats.lastUpdated).toLocaleString()}
                </p>
              )}
            </div>

            {/* Category Breakdown */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Usage by Category
              </h3>
              {usageStats && usageStats.categoryStats.length > 0 ? (
                <div className="space-y-3">
                  {usageStats.categoryStats.map((category) => (
                    <div
                      key={category.categoryId}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">
                          {category.categoryName}
                        </h4>
                        <span className="text-sm text-gray-500">
                          {category.scriptCount} scripts
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Tokens: </span>
                          <span className="font-medium">
                            {formatTokens(category.totalTokens)}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">Cost: </span>
                          <span className="font-medium">
                            {formatCost(category.totalCost)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">
                  No usage data available
                </p>
              )}
            </div>

            {/* Script Breakdown */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Usage by Script
              </h3>
              {usageStats && usageStats.scriptStats.length > 0 ? (
                <div className="space-y-3">
                  {usageStats.scriptStats
                    .sort((a, b) => b.totalCost - a.totalCost)
                    .slice(0, 10)
                    .map((script) => (
                      <div
                        key={script.scriptId}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {script.scriptName}
                            </h4>
                            <p className="text-sm text-gray-500">
                              {script.categoryName}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              script.status === "completed"
                                ? "bg-green-100 text-green-800"
                                : script.status === "generating"
                                ? "bg-blue-100 text-blue-800"
                                : script.status === "paused"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {script.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Tokens: </span>
                            <span className="font-medium">
                              {formatTokens(script.totalTokens)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Cost: </span>
                            <span className="font-medium">
                              {formatCost(script.totalCost)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Progress: </span>
                            <span className="font-medium">
                              {script.completedChapters}/{script.chapterCount}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Created: </span>
                            <span className="font-medium">
                              {new Date(script.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  {usageStats.scriptStats.length > 10 && (
                    <p className="text-center text-gray-500 text-sm">
                      Showing top 10 scripts by cost. Total:{" "}
                      {usageStats.scriptStats.length} scripts
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">
                  No scripts created yet
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Reset Analytics</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to reset all usage analytics? This will
              clear all token and cost tracking data but will not delete your
              scripts.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleResetAnalytics}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded transition-colors"
              >
                Reset Analytics
              </button>
              <button
                onClick={() => setShowResetConfirm(false)}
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

export default Settings;
