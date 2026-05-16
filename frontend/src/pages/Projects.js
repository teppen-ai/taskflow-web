import React, { useEffect, useState } from "react";
import Layout from "@/components/app/Layout";
import { PageHeader } from "@/components/app/UI";
import api, { formatApiErrorDetail } from "@/lib/api";
import { Link } from "react-router-dom";
import { Plus, ArrowUpRight, X } from "lucide-react";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = () => api.get("/projects").then((r) => setProjects(r.data));
  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/projects", { name, description });
      setOpen(false);
      setName("");
      setDescription("");
      await load();
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <PageHeader
        eyebrow="WORKSPACE / PROJECTS"
        title="Projects."
        subtitle="Every workspace you belong to — sorted newest first."
        testid="projects-header"
        right={
          <button
            onClick={() => setOpen(true)}
            className="px-4 py-2.5 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium flex items-center gap-2 transition-colors"
            data-testid="open-create-project-btn"
          >
            <Plus size={16} /> New project
          </button>
        }
      />

      <div className="p-8" data-testid="projects-content">
        {projects.length === 0 ? (
          <div className="bg-white border border-gray-200 p-12 text-center" data-testid="projects-empty">
            <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-3">EMPTY STATE</div>
            <h2 className="font-display text-3xl text-gray-900">Nothing here yet.</h2>
            <p className="text-sm text-gray-600 mt-3 max-w-md mx-auto">
              Create your first project. You'll be its admin and can invite teammates by email.
            </p>
            <button
              onClick={() => setOpen(true)}
              className="mt-6 px-4 py-2.5 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
              data-testid="empty-create-project-btn"
            >
              <Plus size={16} /> Create project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-0 border border-gray-200 bg-white">
            {projects.map((p, i) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}`}
                className={`p-6 hover:bg-gray-50 transition-colors block border-gray-200 ${
                  i % 3 !== 2 ? "md:border-r" : ""
                } border-b`}
                data-testid={`project-link-${p.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="font-mono-label text-[10px] tracking-[0.2em] text-gray-400">
                    PRJ-{p.id.slice(0, 4).toUpperCase()}
                  </div>
                  <ArrowUpRight size={16} className="text-gray-400" />
                </div>
                <div className="font-display text-2xl text-gray-900 mt-2 leading-tight">
                  {p.name}
                </div>
                <p className="text-sm text-gray-600 mt-2 line-clamp-3 min-h-[3.75rem]">
                  {p.description || "No description."}
                </p>
                <div className="mt-5 flex justify-between text-[11px] font-mono-label tracking-wider text-gray-500 border-t border-gray-200 pt-3">
                  <span>{p.member_ids.length} MEMBERS</span>
                  <span>
                    {new Date(p.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="create-project-modal">
          <div className="bg-white border border-gray-200 w-full max-w-lg">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500">── NEW</div>
                <h3 className="font-display text-2xl">Create project</h3>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1 hover:bg-gray-100 transition-colors"
                data-testid="close-create-project-btn"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={create} className="p-6 space-y-5">
              <div>
                <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">NAME</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
                  data-testid="create-project-name-input"
                />
              </div>
              <div>
                <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">DESCRIPTION</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] resize-none"
                  data-testid="create-project-description-input"
                />
              </div>
              {error && (
                <div className="border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2" data-testid="create-project-error">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 border border-gray-300 hover:bg-gray-50 text-sm font-medium transition-colors"
                  data-testid="cancel-create-project-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium transition-colors disabled:opacity-50"
                  data-testid="submit-create-project-btn"
                >
                  {submitting ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
