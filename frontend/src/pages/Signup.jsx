import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await register(name, email, password);
    setLoading(false);
    if (!res.ok) setError(res.error);
    else navigate("/");
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white" data-testid="signup-page">
      <div className="hidden lg:flex flex-col justify-between bg-black text-white p-10 relative overflow-hidden">
        <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-400">
          ── TASKFLOW // SIGN UP
        </div>
        <div className="relative z-10">
          <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-400 mb-4">
            NEW WORKSPACE
          </div>
          <h2 className="font-display text-6xl xl:text-7xl leading-[0.95]">
            Build the<br />team you<br />always wanted.
          </h2>
          <p className="mt-6 max-w-md text-sm text-gray-300 leading-relaxed">
            Spin up a project in 30 seconds. Invite teammates by email. Stop
            duct-taping spreadsheets together.
          </p>
        </div>
        <div className="font-mono-label text-[10px] tracking-[0.2em] text-gray-500">
          NO CREDIT CARD // NO ONBOARDING CALL
        </div>
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-3">
            ── CREATE ACCOUNT
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-none">
            Start shipping.
          </h1>
          <p className="text-sm text-gray-600 mt-3">
            Free during early access.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" data-testid="signup-form">
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">FULL NAME</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                data-testid="signup-name-input"
              />
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">EMAIL</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                data-testid="signup-email-input"
              />
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">
                PASSWORD (MIN 6)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                data-testid="signup-password-input"
              />
            </div>
            {error && (
              <div className="border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2" data-testid="signup-error">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#002FA7] hover:bg-[#00227A] text-white font-medium py-2.5 px-4 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              data-testid="signup-submit-btn"
            >
              {loading ? "Creating…" : "Create account"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-8 text-sm text-gray-600">
            Have an account?{" "}
            <Link to="/login" className="text-[#002FA7] underline underline-offset-4 hover:text-[#00227A]" data-testid="goto-login-link">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
