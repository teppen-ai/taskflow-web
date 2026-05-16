import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) setError(res.error);
    else navigate(location.state?.from || "/");
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white" data-testid="login-page">
      {/* Left: Hero */}
      <div className="hidden lg:flex flex-col justify-between bg-[#002FA7] text-white p-10 relative overflow-hidden">
        <div className="font-mono-label text-[11px] tracking-[0.2em] text-blue-200">
          ── TASKFLOW // V1.0
        </div>
        <div className="relative z-10">
          <div className="font-mono-label text-[11px] tracking-[0.2em] text-blue-200 mb-4">
            PROJECT OPERATING SYSTEM
          </div>
          <h2 className="font-display text-6xl xl:text-7xl leading-[0.95]">
            Ship work,<br />not status<br />meetings.
          </h2>
          <p className="mt-6 max-w-md text-sm text-blue-100 leading-relaxed">
            A Swiss-style command deck for product teams. Plan, assign, and ship —
            without the noise of color-coded chaos.
          </p>
        </div>
        <div className="flex items-center justify-between font-mono-label text-[10px] tracking-[0.2em] text-blue-200">
          <span>EST. 2026</span>
          <span>// HIGH-CONTRAST EDITION</span>
        </div>

        {/* Decorative grid texture */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      {/* Right: Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-3">
            ── LOG IN
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-none">
            Welcome back.
          </h1>
          <p className="text-sm text-gray-600 mt-3">
            Sign in to your TaskFlow workspace.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" data-testid="login-form">
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">
                EMAIL
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@taskflow.com"
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">
                PASSWORD
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                data-testid="login-password-input"
              />
            </div>
            {error && (
              <div className="border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2" data-testid="login-error">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#002FA7] hover:bg-[#00227A] text-white font-medium py-2.5 px-4 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              data-testid="login-submit-btn"
            >
              {loading ? "Signing in…" : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-8 text-sm text-gray-600">
            No account?{" "}
            <Link to="/signup" className="text-[#002FA7] underline underline-offset-4 hover:text-[#00227A]" data-testid="goto-signup-link">
              Create one
            </Link>
          </div>

          <div className="mt-10 border-t border-gray-200 pt-4 font-mono-label text-[10px] tracking-[0.2em] text-gray-400">
            DEMO ACCOUNT: admin@taskflow.com / admin123
          </div>
        </div>
      </div>
    </div>
  );
}
