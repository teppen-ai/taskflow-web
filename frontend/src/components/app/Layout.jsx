import React from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LayoutGrid, FolderKanban, LogOut, User } from "lucide-react";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true, testid: "nav-dashboard" },
  { to: "/projects", label: "Projects", icon: FolderKanban, testid: "nav-projects" },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-[#f9fafb] text-gray-900" data-testid="app-layout">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <Link
          to="/"
          className="px-6 py-6 border-b border-gray-200 block"
          data-testid="brand-logo"
        >
          <div className="flex items-baseline gap-2">
            <div className="w-3 h-3 bg-[#002FA7]" />
            <span className="font-display text-2xl tracking-tighter">taskflow</span>
          </div>
          <div className="font-mono-label text-[10px] tracking-[0.2em] text-gray-400 mt-1">
            ── PROJECT OS // v1.0
          </div>
        </Link>

        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          <div className="font-mono-label text-[10px] tracking-[0.2em] text-gray-400 px-3 mb-2">
            WORKSPACE
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-testid={item.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#002FA7] text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`
              }
            >
              <item.icon size={16} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-[#002FA7] text-white flex items-center justify-center font-display text-sm">
              {user?.name?.[0]?.toUpperCase() || <User size={14} />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate" data-testid="current-user-name">
                {user?.name}
              </div>
              <div className="text-xs text-gray-500 truncate" data-testid="current-user-email">
                {user?.email}
              </div>
            </div>
          </div>
          <button
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
            data-testid="logout-btn"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}
