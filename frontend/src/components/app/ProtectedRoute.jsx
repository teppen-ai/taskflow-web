import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, bootstrapped } = useAuth();
  if (!bootstrapped) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50" data-testid="auth-loading">
        <div className="font-mono-label text-xs tracking-widest text-gray-500">LOADING</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
