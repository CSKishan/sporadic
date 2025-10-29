import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getScript, updateScript } from "../services/storageService";
import { Script } from "../services/storageService";
import {
  generateScript,
  pauseGeneration,
  cancelGeneration,
  resumeGeneration,
  ScriptConfig,
  GenerationCallbacks,
} from "../utils/scriptGenerator";

const GenerationProgress: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [script, setScript] = useState<Script | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentChapter, setCurrentChapter] = useState(1);
  const [status, setStatus] = useState<
    "loading" | "generating" | "paused" | "completed" | "error"
  >("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [generatedChapters, setGeneratedChapters] = useState<
    Array<{ number: number; content: string; preview: string }>
  >([]);
  const [showChapterModal, setShowChapterModal] = useState<number | null>(null);
  const generationStarted = useRef(false);

  useEffect(() => {
    if (!id) {
      navigate("/");
      return;
    }

    loadScript();
  }, [id, navigate]);

  useEffect(() => {
    // Start generation automatically if script is in generating status and not started yet
    if (
      script &&
      script.status === "generating" &&
      !generationStarted.current
    ) {
      startGeneration();
    }
  }, [script]);

  const loadScript = () => {
    if (!id) return;

    const scriptData = getScript(id);
    if (!scriptData) {
      navigate("/");
      return;
    }

    setScript(scriptData);

    // Load existing chapters
    const chapters = scriptData.chapters.map((ch) => ({
      number: ch.chapterNumber,
      content: ch.content,
      preview:
        ch.content.substring(0, 100) + (ch.content.length > 100 ? "..." : ""),
    }));
    setGeneratedChapters(chapters);

    // Set initial progress
    const initialProgress =
      (scriptData.chapters.length / scriptData.chapterCount) * 100;
    setProgress(initialProgress);
    setCurrentChapter(scriptData.chapters.length + 1);

    // Set status based on script status
    if (scriptData.status === "completed") {
      setStatus("completed");
      setProgress(100);
    } else if (scriptData.status === "paused") {
      setStatus("paused");
    } else if (scriptData.status === "error") {
      setStatus("error");
      setErrorMessage("Generation failed. Please try again.");
    } else {
      setStatus("generating");
    }
  };

  const startGeneration = async () => {
    if (!script || !id) return;

    const apiKey = localStorage.getItem("sporadic_api_key");
    if (!apiKey) {
      setStatus("error");
      setErrorMessage("API key not found. Please check your settings.");
      return;
    }

    generationStarted.current = true;
    setStatus("generating");
    setErrorMessage("");

    const config: ScriptConfig = {
      scriptId: id,
      topic: script.topic,
      style: script.style,
      customStyle: script.customStyle || undefined,
      chapterCount: script.chapterCount,
      wordsPerChapter: script.wordsPerChapter,
      transitionType: script.transitionType,
      specialHandling: script.specialHandling,
      selectedModel: script.selectedModel,
      apiKey,
    };

    const callbacks: GenerationCallbacks = {
      onProgress: (newProgress: number) => {
        setProgress(newProgress);
      },
      onChapterComplete: (chapterNumber: number, content: string) => {
        setCurrentChapter(chapterNumber + 1);
        const preview =
          content.substring(0, 100) + (content.length > 100 ? "..." : "");
        setGeneratedChapters((prev) =>
          [
            ...prev.filter((ch) => ch.number !== chapterNumber),
            { number: chapterNumber, content, preview },
          ].sort((a, b) => a.number - b.number)
        );

        // Reload script to get updated data
        loadScript();
      },
      onError: (error: string, chapterNumber?: number) => {
        setStatus("error");
        setErrorMessage(
          chapterNumber ? `Error in Chapter ${chapterNumber}: ${error}` : error
        );
        generationStarted.current = false;
      },
      onStatusChange: (newStatus) => {
        setStatus(newStatus);
        if (newStatus === "completed") {
          setProgress(100);
          generationStarted.current = false;
        } else if (newStatus === "paused") {
          generationStarted.current = false;
        }
      },
    };

    try {
      await generateScript(config, callbacks);
    } catch (error) {
      console.error("Generation error:", error);
      setStatus("error");
      setErrorMessage("An unexpected error occurred during generation.");
      generationStarted.current = false;
    }
  };

  const handlePause = () => {
    if (pauseGeneration()) {
      setStatus("paused");
      generationStarted.current = false;
    }
  };

  const handleResume = async () => {
    if (!script || !id) return;

    const apiKey = localStorage.getItem("sporadic_api_key");
    if (!apiKey) {
      setStatus("error");
      setErrorMessage("API key not found. Please check your settings.");
      return;
    }

    generationStarted.current = true;
    setStatus("generating");
    setErrorMessage("");

    const config: ScriptConfig = {
      scriptId: id,
      topic: script.topic,
      style: script.style,
      customStyle: script.customStyle || undefined,
      chapterCount: script.chapterCount,
      wordsPerChapter: script.wordsPerChapter,
      transitionType: script.transitionType,
      specialHandling: script.specialHandling,
      selectedModel: script.selectedModel,
      apiKey,
    };

    const callbacks: GenerationCallbacks = {
      onProgress: setProgress,
      onChapterComplete: (chapterNumber: number, content: string) => {
        setCurrentChapter(chapterNumber + 1);
        const preview =
          content.substring(0, 100) + (content.length > 100 ? "..." : "");
        setGeneratedChapters((prev) =>
          [
            ...prev.filter((ch) => ch.number !== chapterNumber),
            { number: chapterNumber, content, preview },
          ].sort((a, b) => a.number - b.number)
        );
        loadScript();
      },
      onError: (error: string, chapterNumber?: number) => {
        setStatus("error");
        setErrorMessage(
          chapterNumber ? `Error in Chapter ${chapterNumber}: ${error}` : error
        );
        generationStarted.current = false;
      },
      onStatusChange: (newStatus) => {
        setStatus(newStatus);
        if (newStatus === "completed") {
          setProgress(100);
          generationStarted.current = false;
        }
      },
    };

    try {
      await resumeGeneration(config, callbacks);
    } catch (error) {
      console.error("Resume error:", error);
      setStatus("error");
      setErrorMessage(
        "An unexpected error occurred while resuming generation."
      );
      generationStarted.current = false;
    }
  };

  const handleCancel = () => {
    if (cancelGeneration()) {
      setStatus("error");
      setErrorMessage("Generation cancelled by user.");
      generationStarted.current = false;

      // Update script status
      if (id) {
        updateScript(id, { status: "error" });
      }

      // Navigate back to dashboard after a short delay
      setTimeout(() => {
        navigate("/");
      }, 2000);
    }
  };

  const getStatusDisplay = () => {
    switch (status) {
      case "loading":
        return "Loading...";
      case "generating":
        return `Generating Chapter ${currentChapter} of ${
          script?.chapterCount || 0
        }`;
      case "paused":
        return "Generation Paused";
      case "completed":
        return "Generation Completed!";
      case "error":
        return "Generation Error";
      default:
        return "Unknown Status";
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "generating":
        return "text-blue-600";
      case "paused":
        return "text-yellow-600";
      case "completed":
        return "text-green-600";
      case "error":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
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
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{script.name}</h1>
            <p className="text-gray-600 mt-1">{script.topic}</p>
          </div>
          <Link
            to="/"
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Status and Progress */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-xl font-semibold ${getStatusColor()}`}>
              {getStatusDisplay()}
            </h2>
            <span className="text-sm text-gray-500">
              {Math.round(progress)}% Complete
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div
              className={`h-3 rounded-full transition-all duration-300 ${
                status === "error"
                  ? "bg-red-500"
                  : status === "completed"
                  ? "bg-green-500"
                  : "bg-blue-600"
              }`}
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
              <p className="text-red-600">{errorMessage}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            {status === "generating" && (
              <button
                onClick={handlePause}
                className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Pause
              </button>
            )}

            {status === "paused" && (
              <button
                onClick={handleResume}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Resume
              </button>
            )}

            {(status === "generating" || status === "paused") && (
              <button
                onClick={handleCancel}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
            )}

            {status === "completed" && (
              <Link
                to={`/script/${script.id}`}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                View Full Script
              </Link>
            )}
          </div>
        </div>

        {/* Generated Chapters */}
        {generatedChapters.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Chapters Generated So Far
            </h3>

            <div className="space-y-3">
              {generatedChapters.map((chapter) => (
                <div
                  key={chapter.number}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">
                      Chapter {chapter.number}
                    </h4>
                    <button
                      onClick={() => setShowChapterModal(chapter.number)}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      View Full
                    </button>
                  </div>
                  <p className="text-gray-600 text-sm">{chapter.preview}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chapter Modal */}
      {showChapterModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                Chapter {showChapterModal}
              </h3>
              <button
                onClick={() => setShowChapterModal(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="prose max-w-none">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                {
                  generatedChapters.find((ch) => ch.number === showChapterModal)
                    ?.content
                }
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerationProgress;
