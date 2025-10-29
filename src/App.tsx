import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import Settings from "./components/Settings";
import ScriptGenerator from "./components/ScriptGenerator";
import GenerationProgress from "./components/GenerationProgress";
import ScriptViewer from "./components/ScriptViewer";

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/create" element={<ScriptGenerator />} />
          <Route path="/generate/:id" element={<GenerationProgress />} />
          <Route path="/script/:id" element={<ScriptViewer />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
