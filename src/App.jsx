import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { MessageSquare } from "lucide-react"; // Icon for the button

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import Dashboard from "./pages/Dashboard";
import TopicPage from "./pages/TopicPage";
import AdminPanel from "./pages/AdminPanel";
import JsonUploadPage from "./pages/JsonUploadPage";
import VerifyPage from "./pages/VerifyPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AttemptDetail from "./pages/AttemptDetail";
import { AuthProvider, useAuth } from "./auth/AuthContext";

// --- Helper Components ---

function RequireAuth({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

// 1. New Feedback Widget Component
// This only appears if the user is logged in (has a token)
function FeedbackWidget() {
  const { token } = useAuth();
  
  // Don't show on login/register pages
  if (!token) return null;

  const openFeedback = () => {
    window.open('https://feedback.featurestree.com', '_blank');
  };

  return (
    <button
      onClick={openFeedback}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all duration-200 transform hover:scale-105 group"
      title="Share Feedback or Report Bugs"
    >
      <MessageSquare size={20} />
      <span className="font-medium max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 whitespace-nowrap">
        Feedback
      </span>
    </button>
  );
}

// --- Main App ---

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        {/* 2. Add the Widget here so it floats above all pages */}
        <FeedbackWidget />
        
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/topics/:id" element={<RequireAuth><TopicPage /></RequireAuth>} />
          <Route path="/attempts/:id" element={<RequireAuth><AttemptDetail /></RequireAuth>} />
          
          <Route path="/admin" element={<RequireAuth><AdminPanel /></RequireAuth>} />
          <Route path="/admin/users" element={<RequireAuth><AdminUsersPage /></RequireAuth>} />
          <Route path="/admin/upload" element={<RequireAuth><JsonUploadPage /></RequireAuth>} />
          
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;