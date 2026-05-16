import React, { useEffect, useState } from "react";
import Layout from "@/components/app/Layout";
import { PageHeader, StatCard } from "@/components/app/UI";
import api from "@/lib/api";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Plus, ArrowUpRight } from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    api.get("/dashboard").then((r) => setStats(r.data));
    api.get("/projects").then((r) => setProjects(r.data));
  }, []);

  return (
    <Layout>
      <PageHeader
        eyebrow={`HELLO, ${user?.name?.toUpperCase() || "TEAM"}`}
        title="Operations dashboard."
        subtitle="A single source of truth across every project you participate in."
        testid="dashboard-header"
        right={
          <Link
            to="/projects"
            className="px-4 py-2.5 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium flex items-center gap-2 transition-colors"
            data-testid="dashboard-new-project-link"
          >
            <Plus size={16} /> New project
          </Link>
        }
      />

      <div className="p-8 space-y-10" data-testid="dashboard-content">
        {/* Stat cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-0 border border-gray-200 bg-white divide-x divide-y sm:divide-y-0 divide-gray-200">
          <StatCard
            label="TOTAL PROJECTS"
            value={stats?.total_projects ?? "—"}
            testid="stat-total-projects"
          />
          <StatCard
            label="TOTAL TASKS"
            value={stats?.total_tasks ?? "—"}
            testid="stat-total-tasks"
          />
          <StatCard
            label="IN PROGRESS"
            value={stats?.by_status?.in_progress ?? "—"}
            testid="stat-in-progress"
          />
          <StatCard
            label="DONE"
            value={stats?.by_status?.done ?? "—"}
            testid="stat-done"
          />
          <StatCard
            label="OVERDUE"
            value={stats?.overdue ?? "—"}
            accent
            testid="stat-overdue"
          />
        </section>

        {/* Two-column: per status + per user */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-gray-200 p-6" data-testid="status-breakdown-card">
            <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-4">
              ── TASKS BY STATUS
            </div>
            <StatusBar label="To Do" value={stats?.by_status?.todo ?? 0} total={stats?.total_tasks || 1} color="#9CA3AF" testid="bar-todo" />
            <StatusBar label="In Progress" value={stats?.by_status?.in_progress ?? 0} total={stats?.total_tasks || 1} color="#EAB308" testid="bar-in-progress" />
            <StatusBar label="Done" value={stats?.by_status?.done ?? 0} total={stats?.total_tasks || 1} color="#059669" testid="bar-done" />
          </div>

          <div className="bg-white border border-gray-200 p-6" data-testid="per-user-card">
            <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-4">
              ── TASKS PER USER
            </div>
            {(!stats || stats.per_user.length === 0) && (
              <div className="text-sm text-gray-500">No assignments yet.</div>
            )}
            <ul className="divide-y divide-gray-200">
              {stats?.per_user?.map((u) => (
                <li key={u.user_id} className="flex justify-between py-2.5 text-sm" data-testid={`per-user-${u.user_id}`}>
                  <span className="text-gray-900 font-medium">{u.name}</span>
                  <span className="tabular-nums text-gray-600">{u.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Recent projects */}
        <section>
          <div className="flex items-end justify-between mb-4">
            <div>
              <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500">
                ── ACTIVE PROJECTS
              </div>
              <h2 className="font-display text-2xl mt-1">Your workspaces</h2>
            </div>
            <Link
              to="/projects"
              className="text-sm text-[#002FA7] font-medium flex items-center gap-1 hover:gap-2 transition-all"
              data-testid="view-all-projects-link"
            >
              View all <ArrowUpRight size={14} />
            </Link>
          </div>
          {projects.length === 0 ? (
            <div className="bg-white border border-gray-200 p-10 text-center" data-testid="no-projects-empty">
              <div className="font-display text-2xl text-gray-900">No projects yet.</div>
              <p className="text-sm text-gray-600 mt-2">Create your first project to get going.</p>
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#002FA7] text-white text-sm font-medium hover:bg-[#00227A] transition-colors"
                data-testid="empty-create-project-link"
              >
                <Plus size={14} /> New project
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border border-gray-200 bg-white divide-y md:divide-y-0 md:divide-x divide-gray-200">
              {projects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="p-6 hover:bg-gray-50 transition-colors block"
                  data-testid={`project-card-${p.id}`}
                >
                  <div className="font-mono-label text-[10px] tracking-[0.2em] text-gray-400 mb-2">
                    PROJECT
                  </div>
                  <div className="font-display text-xl text-gray-900">{p.name}</div>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2 min-h-[2rem]">
                    {p.description || "—"}
                  </p>
                  <div className="mt-4 flex justify-between items-center text-[11px] font-mono-label tracking-wider text-gray-500">
                    <span>{p.member_ids.length} MEMBERS</span>
                    <ArrowUpRight size={14} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}

function StatusBar({ label, value, total, color, testid }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="mb-4 last:mb-0" data-testid={testid}>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="font-medium text-gray-900">{label}</span>
        <span className="tabular-nums text-gray-600">
          {value} / {total} ({pct}%)
        </span>
      </div>
      <div className="h-2 bg-gray-100 w-full">
        <div className="h-2" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
