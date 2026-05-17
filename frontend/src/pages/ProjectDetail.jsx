import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Layout from "@/components/app/Layout";
import { PageHeader, Pill } from "@/components/app/UI";
import api, { formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  Plus,
  X,
  ChevronLeft,
  Users,
  Search,
  Trash2,
  LayoutGrid,
  Rows,
  AlertTriangle,
  Calendar,
} from "lucide-react";

const COLUMNS = [
  { key: "todo", label: "To Do", swatch: "#9CA3AF" },
  { key: "in_progress", label: "In Progress", swatch: "#EAB308" },
  { key: "done", label: "Done", swatch: "#059669" },
];

const PRIORITY_PILL = { low: "gray", medium: "blue", high: "red" };

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [view, setView] = useState("kanban"); // 'kanban' | 'list'
  const [filters, setFilters] = useState({ search: "", priority: "", assignee_id: "" });
  const [taskModal, setTaskModal] = useState({ open: false, mode: "create", task: null });
  const [memberModal, setMemberModal] = useState(false);

  const isAdmin = !!project && project.admin_ids.includes(user.id);

  const loadProject = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data);
    } catch (e) {
      if (e.response?.status === 404 || e.response?.status === 403) navigate("/projects");
    }
  }, [id, navigate]);

  const loadTasks = useCallback(async () => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.priority) params.set("priority", filters.priority);
    if (filters.assignee_id) params.set("assignee_id", filters.assignee_id);
    const { data } = await api.get(`/projects/${id}/tasks?${params.toString()}`);
    setTasks(data);
  }, [id, filters]);

  useEffect(() => {
    loadProject();
    api.get("/users").then((r) => setAllUsers(r.data));
  }, [loadProject]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const userMap = useMemo(() => {
    const m = {};
    allUsers.forEach((u) => (m[u.id] = u));
    return m;
  }, [allUsers]);

  const members = useMemo(() => {
    if (!project) return [];
    return project.member_ids.map((mid) => userMap[mid]).filter(Boolean);
  }, [project, userMap]);

  const onDropTask = async (taskId, newStatus) => {
    const t = tasks.find((x) => x.id === taskId);
    if (!t || t.status === newStatus) return;
    // optimistic
    setTasks((prev) => prev.map((x) => (x.id === taskId ? { ...x, status: newStatus } : x)));
    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus });
    } catch (e) {
      // rollback
      setTasks((prev) => prev.map((x) => (x.id === taskId ? { ...x, status: t.status } : x)));
      alert(formatApiErrorDetail(e.response?.data?.detail) || e.message);
    }
  };

  const onDeleteProject = async () => {
    if (!window.confirm("Delete this project and all its tasks?")) return;
    try {
      await api.delete(`/projects/${id}`);
      navigate("/projects");
    } catch (e) {
      alert(formatApiErrorDetail(e.response?.data?.detail) || e.message);
    }
  };

  if (!project) {
    return (
      <Layout>
        <div className="p-10 font-mono-label text-[11px] tracking-[0.2em] text-gray-500">LOADING PROJECT…</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        eyebrow={`PRJ-${project.id.slice(0, 4).toUpperCase()} // ${isAdmin ? "ADMIN" : "MEMBER"}`}
        title={project.name}
        subtitle={project.description || "No description."}
        testid="project-detail-header"
        right={
          <>
            <Link
              to="/projects"
              className="px-3 py-2 border border-gray-300 text-sm font-medium hover:bg-gray-50 flex items-center gap-1 transition-colors"
              data-testid="back-to-projects-link"
            >
              <ChevronLeft size={14} /> Projects
            </Link>
            <button
              onClick={() => setMemberModal(true)}
              className="px-3 py-2 border border-gray-300 text-sm font-medium hover:bg-gray-50 flex items-center gap-1 transition-colors"
              data-testid="open-members-btn"
            >
              <Users size={14} /> Members ({members.length})
            </button>
            {isAdmin && (
              <>
                <button
                  onClick={() => setTaskModal({ open: true, mode: "create", task: null })}
                  className="px-4 py-2 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium flex items-center gap-1 transition-colors"
                  data-testid="open-create-task-btn"
                >
                  <Plus size={14} /> Task
                </button>
                <button
                  onClick={onDeleteProject}
                  className="px-3 py-2 border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 flex items-center gap-1 transition-colors"
                  data-testid="delete-project-btn"
                  title="Delete project"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </>
        }
      />

      <div className="px-8 py-5 border-b border-gray-200 bg-white flex flex-wrap items-center gap-3" data-testid="filters-bar">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search tasks…"
            className="w-full border border-gray-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7]"
            data-testid="search-input"
          />
        </div>
        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#002FA7]"
          data-testid="filter-priority"
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <select
          value={filters.assignee_id}
          onChange={(e) => setFilters({ ...filters, assignee_id: e.target.value })}
          className="border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#002FA7]"
          data-testid="filter-assignee"
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <div className="ml-auto flex border border-gray-300" data-testid="view-toggle">
          <button
            onClick={() => setView("kanban")}
            className={`px-3 py-2 text-sm font-medium flex items-center gap-1.5 transition-colors ${
              view === "kanban" ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
            data-testid="view-kanban-btn"
          >
            <LayoutGrid size={14} /> Board
          </button>
          <button
            onClick={() => setView("list")}
            className={`px-3 py-2 text-sm font-medium flex items-center gap-1.5 border-l border-gray-300 transition-colors ${
              view === "list" ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
            data-testid="view-list-btn"
          >
            <Rows size={14} /> List
          </button>
        </div>
      </div>

      <div className="p-8" data-testid="project-detail-content">
        {view === "kanban" ? (
          <KanbanBoard
            tasks={tasks}
            userMap={userMap}
            onDrop={onDropTask}
            onOpen={(t) => setTaskModal({ open: true, mode: "edit", task: t })}
            isAdmin={isAdmin}
            currentUserId={user.id}
          />
        ) : (
          <TaskList
            tasks={tasks}
            userMap={userMap}
            onOpen={(t) => setTaskModal({ open: true, mode: "edit", task: t })}
          />
        )}
      </div>

      {taskModal.open && (
        <TaskDialog
          mode={taskModal.mode}
          task={taskModal.task}
          members={members}
          isAdmin={isAdmin}
          currentUserId={user.id}
          projectId={id}
          onClose={() => setTaskModal({ open: false, mode: "create", task: null })}
          onSaved={loadTasks}
        />
      )}

      {memberModal && (
        <MemberDialog
          project={project}
          members={members}
          isAdmin={isAdmin}
          onClose={() => setMemberModal(false)}
          onChanged={loadProject}
        />
      )}
    </Layout>
  );
}

function KanbanBoard({ tasks, userMap, onDrop, onOpen, isAdmin, currentUserId }) {
  const [dragOver, setDragOver] = useState(null);
  const grouped = useMemo(() => {
    const out = { todo: [], in_progress: [], done: [] };
    tasks.forEach((t) => out[t.status]?.push(t));
    return out;
  }, [tasks]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="kanban-board">
      {COLUMNS.map((col) => (
        <div
          key={col.key}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(col.key);
          }}
          onDragLeave={() => setDragOver((c) => (c === col.key ? null : c))}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain");
            setDragOver(null);
            onDrop(id, col.key);
          }}
          className={`bg-gray-50 border border-gray-200 p-4 flex flex-col gap-3 min-h-[300px] transition-colors ${
            dragOver === col.key ? "kanban-col-over" : ""
          }`}
          data-testid={`kanban-col-${col.key}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2" style={{ backgroundColor: col.swatch }} />
              <span className="font-mono-label text-[11px] tracking-[0.2em] text-gray-700">
                {col.label.toUpperCase()}
              </span>
            </div>
            <span className="font-mono-label text-[11px] tabular-nums text-gray-500">
              {grouped[col.key].length}
            </span>
          </div>
          {grouped[col.key].length === 0 && (
            <div className="text-xs text-gray-400 py-6 text-center border border-dashed border-gray-300">
              Drop tasks here
            </div>
          )}
          {grouped[col.key].map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              userMap={userMap}
              onOpen={onOpen}
              draggable={isAdmin || t.assignee_id === currentUserId}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function TaskCard({ task, userMap, onOpen, draggable }) {
  const overdue =
    task.status !== "done" && task.due_date && task.due_date < new Date().toISOString().slice(0, 10);
  const assignee = task.assignee_id ? userMap[task.assignee_id] : null;
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.currentTarget.classList.add("kanban-card-drag");
      }}
      onDragEnd={(e) => e.currentTarget.classList.remove("kanban-card-drag")}
      onClick={() => onOpen(task)}
      className={`bg-white border border-gray-200 p-3 hover:border-gray-500 transition-colors ${
        draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
      }`}
      data-testid={`task-card-${task.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-gray-900 leading-snug">{task.title}</h4>
        <Pill color={PRIORITY_PILL[task.priority] || "gray"} testid={`priority-pill-${task.id}`}>
          {task.priority}
        </Pill>
      </div>
      {task.description && (
        <p className="text-xs text-gray-600 mt-2 line-clamp-2">{task.description}</p>
      )}
      <div className="mt-3 flex items-center justify-between text-[11px] text-gray-500 font-mono-label tracking-wider">
        <span className="flex items-center gap-1">
          {task.due_date ? (
            <>
              {overdue && <AlertTriangle size={11} className="text-red-600" />}
              <Calendar size={11} />
              <span className={overdue ? "text-red-700 font-semibold" : ""}>{task.due_date}</span>
            </>
          ) : (
            <span>NO DUE</span>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          {assignee ? (
            <>
              <span className="w-5 h-5 bg-[#002FA7] text-white flex items-center justify-center text-[10px] font-bold">
                {assignee.name[0].toUpperCase()}
              </span>
              <span className="text-gray-700">{assignee.name.split(" ")[0]}</span>
            </>
          ) : (
            <span>UNASSIGNED</span>
          )}
        </span>
      </div>
    </div>
  );
}

function TaskList({ tasks, userMap, onOpen }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="bg-white border border-gray-200" data-testid="task-list-view">
      <div className="grid grid-cols-12 px-4 py-3 font-mono-label text-[10px] tracking-[0.2em] text-gray-500 border-b border-gray-200 bg-gray-50">
        <div className="col-span-5">TITLE</div>
        <div className="col-span-2">STATUS</div>
        <div className="col-span-2">PRIORITY</div>
        <div className="col-span-2">DUE</div>
        <div className="col-span-1">ASSIGNEE</div>
      </div>
      {tasks.length === 0 && (
        <div className="px-4 py-10 text-center text-sm text-gray-500" data-testid="tasks-empty">
          No tasks match.
        </div>
      )}
      {tasks.map((t) => {
        const overdue = t.status !== "done" && t.due_date && t.due_date < today;
        const a = t.assignee_id ? userMap[t.assignee_id] : null;
        return (
          <button
            key={t.id}
            onClick={() => onOpen(t)}
            className="w-full grid grid-cols-12 px-4 py-3 text-sm border-b border-gray-100 hover:bg-gray-50 text-left transition-colors items-center"
            data-testid={`task-row-${t.id}`}
          >
            <div className="col-span-5 font-medium text-gray-900 truncate">{t.title}</div>
            <div className="col-span-2">
              <Pill
                color={t.status === "done" ? "green" : t.status === "in_progress" ? "yellow" : "gray"}
              >
                {t.status.replace("_", " ")}
              </Pill>
            </div>
            <div className="col-span-2">
              <Pill color={PRIORITY_PILL[t.priority] || "gray"}>{t.priority}</Pill>
            </div>
            <div className={`col-span-2 text-xs ${overdue ? "text-red-700 font-semibold" : "text-gray-600"}`}>
              {t.due_date || "—"}
            </div>
            <div className="col-span-1 text-xs text-gray-700 truncate">{a?.name || "—"}</div>
          </button>
        );
      })}
    </div>
  );
}

function TaskDialog({ mode, task, members, isAdmin, currentUserId, projectId, onClose, onSaved }) {
  const editingExisting = mode === "edit";
  const canEditAll = isAdmin;
  const canEditStatus = isAdmin || (editingExisting && task.assignee_id === currentUserId);

  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    due_date: task?.due_date || "",
    priority: task?.priority || "medium",
    assignee_id: task?.assignee_id || "",
    status: task?.status || "todo",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (editingExisting) {
        const payload = {};
        if (canEditAll) {
          payload.title = form.title;
          payload.description = form.description;
          payload.due_date = form.due_date || null;
          payload.priority = form.priority;
          payload.assignee_id = form.assignee_id || null;
        }
        if (canEditStatus) payload.status = form.status;
        await api.patch(`/tasks/${task.id}`, payload);
      } else {
        await api.post(`/projects/${projectId}/tasks`, {
          title: form.title,
          description: form.description,
          due_date: form.due_date || null,
          priority: form.priority,
          assignee_id: form.assignee_id || null,
          status: form.status,
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      onSaved();
      onClose();
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="task-dialog">
      <div className="bg-white border border-gray-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500">
              ── {editingExisting ? "EDIT TASK" : "NEW TASK"}
            </div>
            <h3 className="font-display text-2xl">{editingExisting ? task.title : "Create task"}</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100" data-testid="task-dialog-close-btn">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-5">
          <div>
            <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">TITLE</label>
            <input
              required
              disabled={editingExisting && !canEditAll}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] disabled:bg-gray-50 disabled:text-gray-500"
              data-testid="task-title-input"
            />
          </div>
          <div>
            <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">DESCRIPTION</label>
            <textarea
              rows={3}
              disabled={editingExisting && !canEditAll}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] resize-none disabled:bg-gray-50 disabled:text-gray-500"
              data-testid="task-description-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">DUE DATE</label>
              <input
                type="date"
                disabled={editingExisting && !canEditAll}
                value={form.due_date || ""}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] disabled:bg-gray-50"
                data-testid="task-due-date-input"
              />
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">PRIORITY</label>
              <select
                disabled={editingExisting && !canEditAll}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#002FA7] disabled:bg-gray-50"
                data-testid="task-priority-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">ASSIGNEE</label>
              <select
                disabled={editingExisting && !canEditAll}
                value={form.assignee_id}
                onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#002FA7] disabled:bg-gray-50"
                data-testid="task-assignee-input"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 block mb-2">STATUS</label>
              <select
                disabled={!canEditStatus}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-gray-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#002FA7] disabled:bg-gray-50"
                data-testid="task-status-input"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
          {error && (
            <div className="border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2" data-testid="task-dialog-error">
              {error}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-2">
            <div>
              {editingExisting && isAdmin && (
                <button
                  type="button"
                  onClick={remove}
                  className="px-3 py-2 border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 flex items-center gap-1 transition-colors"
                  data-testid="task-delete-btn"
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 hover:bg-gray-50 text-sm font-medium transition-colors"
                data-testid="task-cancel-btn"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || (editingExisting && !canEditAll && !canEditStatus)}
                className="px-4 py-2 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium transition-colors disabled:opacity-50"
                data-testid="task-submit-btn"
              >
                {submitting ? "Saving…" : editingExisting ? "Save" : "Create"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function MemberDialog({ project, members, isAdmin, onClose, onChanged }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post(`/projects/${project.id}/members`, { email, role });
      setEmail("");
      setRole("member");
      await onChanged();
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (memberId) => {
    if (!window.confirm("Remove this member?")) return;
    try {
      await api.delete(`/projects/${project.id}/members/${memberId}`);
      await onChanged();
    } catch (err) {
      alert(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="member-dialog">
      <div className="bg-white border border-gray-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500">── TEAM</div>
            <h3 className="font-display text-2xl">Members</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100" data-testid="member-dialog-close-btn">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <ul className="divide-y divide-gray-200 border border-gray-200" data-testid="member-list">
            {members.map((m) => {
              const isProjAdmin = project.admin_ids.includes(m.id);
              const isCreator = project.created_by === m.id;
              return (
                <li key={m.id} className="flex items-center justify-between p-3" data-testid={`member-row-${m.id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-[#002FA7] text-white flex items-center justify-center font-display">
                      {m.name[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900 truncate">{m.name}</div>
                      <div className="text-xs text-gray-500 truncate">{m.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Pill color={isProjAdmin ? "blue" : "gray"}>
                      {isCreator ? "Admin" : "Member"}
                      {/* {isCreator ? "Owner" : isProjAdmin ? "Admin" : "Member"} */}
                    </Pill>
                    {isAdmin && !isCreator && (
                      <button
                        onClick={() => remove(m.id)}
                        className="p-1.5 hover:bg-red-50 text-red-700 transition-colors"
                        data-testid={`remove-member-${m.id}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {isAdmin && (
            <form onSubmit={add} className="space-y-3 pt-2 border-t border-gray-200" data-testid="add-member-form">
              <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 pt-3">── ADD MEMBER</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="email"
                  required
                  placeholder="email@team.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="sm:col-span-2 border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-[#002FA7]"
                  data-testid="add-member-email-input"
                />
                {/* <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="border border-gray-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#002FA7]"
                  data-testid="add-member-role-input"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select> */}
                {error && <div className="text-red-700 bg-red-50 border border-red-200 px-3 py-2 text-sm" data-testid="add-member-error">{error}</div>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-4 py-2.5 bg-[#002FA7] hover:bg-[#00227A] text-white text-sm font-medium transition-colors disabled:opacity-50"
                  data-testid="add-member-submit-btn"
                >
                  {submitting ? "Adding…" : "Add member"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
