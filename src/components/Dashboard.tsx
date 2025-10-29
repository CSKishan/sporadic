import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  getCategories,
  getScripts,
  deleteScript,
  moveScriptToCategory,
  addCategory,
  deleteCategory,
  getCategoryName,
  initializeStorage,
} from "../services/storageService";
import { Script, Category } from "../services/storageService";

const Dashboard: React.FC = () => {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(
    null
  );

  // Load data on component mount
  useEffect(() => {
    initializeStorage();
    loadData();
  }, []);

  const loadData = () => {
    setCategories(getCategories());
    setScripts(getScripts());
  };

  const filteredScripts =
    selectedCategory === "all"
      ? scripts
      : scripts.filter((script) => script.categoryId === selectedCategory);

  const handleDeleteScript = (scriptId: string) => {
    if (deleteScript(scriptId)) {
      loadData();
      setShowDeleteConfirm(null);
    }
  };

  const handleMoveScript = (scriptId: string, newCategoryId: string) => {
    if (moveScriptToCategory(scriptId, newCategoryId)) {
      loadData();
    }
  };

  const handleCreateCategory = () => {
    if (newCategoryName.trim()) {
      addCategory(newCategoryName.trim());
      setNewCategoryName("");
      setShowNewCategoryModal(false);
      loadData();
    }
  };

  const handleDeleteCategory = (categoryId: string) => {
    const result = deleteCategory(categoryId);
    if (result.success) {
      if (selectedCategory === categoryId) {
        setSelectedCategory("all");
      }
      loadData();
    } else {
      alert(result.message);
    }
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

  const getProgressText = (script: Script) => {
    if (script.status === "completed") {
      return `${script.chapters.length}/${script.chapterCount} chapters`;
    } else if (script.status === "generating" || script.status === "paused") {
      const progress = Math.round(
        (script.chapters.length / script.chapterCount) * 100
      );
      return `${progress}% (${script.chapters.length}/${script.chapterCount})`;
    } else {
      return `${script.chapters.length}/${script.chapterCount} chapters`;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            <span className="text-blue-600">Sporadic</span> Dashboard
          </h1>
          <Link
            to="/settings"
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Settings
          </Link>
        </div>

        {/* Filters and Actions */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Category Filter */}
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-gray-700">
                Filter by category:
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowNewCategoryModal(true)}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                + New Category
              </button>
            </div>

            {/* Create Script Button */}
            <Link
              to="/create"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
            >
              + New Script
            </Link>
          </div>
        </div>

        {/* Scripts Grid */}
        {filteredScripts.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📝</div>
            <h2 className="text-xl text-gray-600 mb-4">
              {selectedCategory === "all"
                ? "No scripts yet"
                : "No scripts in this category"}
            </h2>
            <Link
              to="/create"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Create Your First Script
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredScripts.map((script) => (
              <div
                key={script.id}
                className="bg-white rounded-lg shadow hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  {/* Script Header */}
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 text-lg truncate pr-2">
                      {script.name}
                    </h3>
                    {getStatusBadge(script.status)}
                  </div>

                  {/* Category */}
                  <div className="flex items-center mb-3">
                    <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {getCategoryName(script.categoryId)}
                    </span>
                  </div>

                  {/* Progress */}
                  <div className="mb-3">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{getProgressText(script)}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${
                            (script.chapters.length / script.chapterCount) * 100
                          }%`,
                        }}
                      ></div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="text-sm text-gray-600 space-y-1 mb-4">
                    <p>Created: {formatDate(script.createdAt)}</p>
                    <p>Style: {script.style}</p>
                    <p>Chapters: {script.chapterCount}</p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      {script.status === "generating" ||
                      script.status === "paused" ? (
                        <Link
                          to={`/generate/${script.id}`}
                          className="flex-1 bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded text-sm font-medium text-center transition-colors"
                        >
                          Continue
                        </Link>
                      ) : (
                        <Link
                          to={`/script/${script.id}`}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm font-medium text-center transition-colors"
                        >
                          View
                        </Link>
                      )}
                      <button
                        onClick={() => setShowDeleteConfirm(script.id)}
                        className="px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded text-sm font-medium transition-colors"
                      >
                        Delete
                      </button>
                    </div>

                    {/* Move to Category */}
                    <select
                      value={script.categoryId}
                      onChange={(e) =>
                        handleMoveScript(script.id, e.target.value)
                      }
                      className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          Move to: {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Category Management */}
        {selectedCategory !== "all" && (
          <div className="mt-6 text-center">
            <button
              onClick={() => handleDeleteCategory(selectedCategory)}
              className="text-red-600 hover:text-red-700 text-sm font-medium"
            >
              Delete "{getCategoryName(selectedCategory)}" Category
            </button>
          </div>
        )}
      </div>

      {/* New Category Modal */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Create New Category</h3>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Category name"
              className="w-full border border-gray-300 rounded px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === "Enter" && handleCreateCategory()}
            />
            <div className="flex gap-3">
              <button
                onClick={handleCreateCategory}
                disabled={!newCategoryName.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-2 rounded transition-colors"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowNewCategoryModal(false);
                  setNewCategoryName("");
                }}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Delete Script</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this script? This action cannot be
              undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleDeleteScript(showDeleteConfirm)}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteConfirm(null)}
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

export default Dashboard;
