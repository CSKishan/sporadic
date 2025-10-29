import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getScript,
  updateScript,
  deleteScript,
  getCategories,
  moveScriptToCategory,
  updateYouTubeMetadataTokensAndCost,
} from "../services/storageService";
import { generateYouTubeMetadata } from "../services/openRouterService";
import { estimateMetadataCost } from "../utils/costEstimator";
import { Script, Category } from "../services/storageService";

const ScriptViewer: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [script, setScript] = useState<Script | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<"script" | "metadata">("script");
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [isGeneratingMetadata, setIsGeneratingMetadata] = useState(false);
  const [metadataError, setMetadataError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!id) {
      navigate("/");
      return;
    }

    loadScript();
    setCategories(getCategories());
  }, [id, navigate]);

  const loadScript = () => {
    if (!id) return;

    const scriptData = getScript(id);
    if (!scriptData) {
      navigate("/");
      return;
    }

    setScript(scriptData);
    setEditedName(scriptData.name);
  };

  const handleSaveName = () => {
    if (!script || !id || !editedName.trim()) return;

    updateScript(id, { name: editedName.trim() });
    setScript((prev) => (prev ? { ...prev, name: editedName.trim() } : null));
    setIsEditingName(false);
  };

  const handleCategoryChange = (newCategoryId: string) => {
    if (!script || !id) return;

    moveScriptToCategory(id, newCategoryId);
    setScript((prev) => (prev ? { ...prev, categoryId: newCategoryId } : null));
  };

  const handleGenerateMetadata = async () => {
    if (!script || !id) return;

    const apiKey = localStorage.getItem("sporadic_api_key");
    if (!apiKey) {
      setMetadataError("Please set your API key in Settings");
      return;
    }

    if (script.chapters.length === 0) {
      setMetadataError("No script content available to generate metadata");
      return;
    }

    setIsGeneratingMetadata(true);
    setMetadataError("");

    try {
      // Combine all chapters into one script
      const fullScript = script.chapters
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
        .map((ch) => `Chapter ${ch.chapterNumber}:\n${ch.content}`)
        .join("\n\n");

      const result = await generateYouTubeMetadata(
        fullScript,
        script.topic,
        apiKey
      );

      if (result.error) {
        setMetadataError(result.error);
      } else {
        // Calculate metadata generation cost
        const metadataEstimate = estimateMetadataCost();

        // Update script with metadata and tracking
        updateScript(id, {
          youtubeDescription: result.description || null,
          youtubeTags: result.tags || null,
        });

        // Track tokens and cost for metadata generation
        updateYouTubeMetadataTokensAndCost(
          id,
          metadataEstimate.estimatedTokens,
          metadataEstimate.estimatedCost
        );

        loadScript(); // Reload to get updated data
        setActiveTab("metadata"); // Switch to metadata tab
      }
    } catch (error) {
      console.error("Error generating metadata:", error);
      setMetadataError(
        "An unexpected error occurred while generating metadata"
      );
    } finally {
      setIsGeneratingMetadata(false);
    }
  };

  const handleDeleteScript = () => {
    if (!id) return;

    if (deleteScript(id)) {
      navigate("/");
    }
  };

  const downloadScript = (format: "full" | "chapters") => {
    if (!script) return;

    if (format === "full") {
      // Download as single file
      const fullScript = script.chapters
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
        .map((ch) => `Chapter ${ch.chapterNumber}:\n${ch.content}`)
        .join("\n\n");

      const content = `${script.name}\n${"=".repeat(
        script.name.length
      )}\n\nTopic: ${script.topic}\nStyle: ${script.style}\nCreated: ${new Date(
        script.createdAt
      ).toLocaleDateString()}\n\n${fullScript}`;

      downloadFile(`${script.name}.txt`, content);
    } else {
      // Download as ZIP (simulated with multiple downloads)
      script.chapters
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
        .forEach((ch) => {
          const content = `${script.name} - Chapter ${
            ch.chapterNumber
          }\n${"=".repeat(40)}\n\n${ch.content}`;
          downloadFile(
            `${script.name} - Chapter ${ch.chapterNumber}.txt`,
            content
          );
        });
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: Script["status"]) => {
    const statusConfig = {
      generating: { color: "bg-blue-100 text-blue-800", text: "Generating..." },
      paused: { color: "bg-yellow-100 text-yellow-800", text: "Paused" },
      completed: { color: "bg-green-100 text-green-800", text: "Completed" },
      error: { color: "bg-red-100 text-red-800", text: "Error" },
    };

    const config = statusConfig[status];
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.text}
      </span>
    );
  };

  if (!script) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading script...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex-1">
            {isEditingName ? (
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="text-3xl font-bold bg-white border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === "Enter" && handleSaveName()}
                />
                <button
                  onClick={handleSaveName}
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setIsEditingName(false);
                    setEditedName(script.name);
                  }}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-3 py-1 rounded text-sm"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold text-gray-900">
                  {script.name}
                </h1>
                <button
                  onClick={() => setIsEditingName(true)}
                  className="text-blue-600 hover:text-blue-700 text-sm"
                >
                  Edit
                </button>
              </div>
            )}
          </div>
          <Link
            to="/"
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Script Info */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={script.categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <div>{getStatusBadge(script.status)}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Created
              </label>
              <p className="text-sm text-gray-600">
                {new Date(script.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Progress
              </label>
              <p className="text-sm text-gray-600">
                {script.chapters.length}/{script.chapterCount} chapters
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Style
              </label>
              <p className="text-sm text-gray-600">{script.style}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model
              </label>
              <p className="text-sm text-gray-600">{script.selectedModel}</p>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Topic
            </label>
            <p className="text-sm text-gray-600">{script.topic}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex flex-wrap gap-3">
            {(script.status === "generating" || script.status === "paused") && (
              <Link
                to={`/generate/${script.id}`}
                className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Resume Generation
              </Link>
            )}

            {script.chapters.length > 0 && (
              <>
                <button
                  onClick={() => downloadScript("full")}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Download Full Script
                </button>
                <button
                  onClick={() => downloadScript("chapters")}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Download Individual Chapters
                </button>
              </>
            )}

            {script.status === "completed" &&
              script.chapters.length > 0 &&
              !script.youtubeDescription && (
                <button
                  onClick={handleGenerateMetadata}
                  disabled={isGeneratingMetadata}
                  className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {isGeneratingMetadata
                    ? "Generating..."
                    : "Generate YouTube Metadata"}
                </button>
              )}

            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Delete Script
            </button>
          </div>

          {metadataError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
              <p className="text-red-600 text-sm">{metadataError}</p>
            </div>
          )}
        </div>

        {/* Content Tabs */}
        <div className="bg-white rounded-lg shadow">
          {/* Tab Headers */}
          <div className="border-b border-gray-200">
            <nav className="flex">
              <button
                onClick={() => setActiveTab("script")}
                className={`px-6 py-3 text-sm font-medium border-b-2 ${
                  activeTab === "script"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Script Content ({script.chapters.length} chapters)
              </button>
              <button
                onClick={() => setActiveTab("metadata")}
                className={`px-6 py-3 text-sm font-medium border-b-2 ${
                  activeTab === "metadata"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                YouTube Metadata
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === "script" && (
              <div>
                {script.chapters.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No chapters generated yet.</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {script.chapters
                      .sort((a, b) => a.chapterNumber - b.chapterNumber)
                      .map((chapter) => (
                        <div
                          key={chapter.chapterNumber}
                          className="border-b border-gray-200 pb-6 last:border-b-0"
                        >
                          <h3 className="text-xl font-semibold text-gray-900 mb-3">
                            Chapter {chapter.chapterNumber}
                          </h3>
                          <div className="prose max-w-none">
                            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">
                              {chapter.content}
                            </pre>
                          </div>
                          <p className="text-xs text-gray-400 mt-3">
                            Generated:{" "}
                            {new Date(chapter.generatedAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "metadata" && (
              <div>
                {!script.youtubeDescription && !script.youtubeTags ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">
                      No YouTube metadata generated yet.
                    </p>
                    {script.status === "completed" &&
                      script.chapters.length > 0 && (
                        <button
                          onClick={handleGenerateMetadata}
                          disabled={isGeneratingMetadata}
                          className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg transition-colors"
                        >
                          {isGeneratingMetadata
                            ? "Generating..."
                            : "Generate YouTube Metadata"}
                        </button>
                      )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {script.youtubeDescription && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">
                          Description
                        </h3>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700">
                            {script.youtubeDescription}
                          </pre>
                        </div>
                      </div>
                    )}

                    {script.youtubeTags && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">
                          Tags
                        </h3>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex flex-wrap gap-2">
                            {script.youtubeTags.split(",").map((tag, index) => (
                              <span
                                key={index}
                                className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs"
                              >
                                {tag.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Delete Script</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete "{script.name}"? This action
              cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDeleteScript}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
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

export default ScriptViewer;
