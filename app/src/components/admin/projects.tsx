import { Link, useNavigate } from "@tanstack/react-router";
import { ListChecks, PencilSimple, Plus, Trash, X } from "@phosphor-icons/react";
import { useState } from "react";

import { type Project, type ProjectColor, useAdminData } from "./data";
import { useBookmarks } from "./prefs";
import { Confirm, Field, useToast } from "./ui";

const colors: { id: ProjectColor; label: string }[] = [
  { id: "blue", label: "Blue" },
  { id: "violet", label: "Violet" },
  { id: "green", label: "Green" },
  { id: "red", label: "Red" },
  { id: "grey", label: "Grey" },
];

export function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const { saveProject } = useAdminData();
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<ProjectColor>(project?.color ?? "blue");
  const [category, setCategory] = useState(project?.category ?? "");
  const [due, setDue] = useState(project?.due_date ?? "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim()) return toast("Give the project a name.", "err");
    setBusy(true);
    try {
      const saved = await saveProject({ name: name.trim(), description: description.trim(), color, category: category.trim(), due_date: due || null }, project?.id);
      toast(project ? "Project saved." : "Project created.");
      onClose();
      if (!project) void navigate({ to: "/admin/projects/$projectId", params: { projectId: saved.id } });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save the project.", "err");
      setBusy(false);
    }
  };

  return (
    <div className="nma-modal" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()} role="presentation">
      <form
        aria-modal="true"
        className="nma-modal__card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        role="dialog"
      >
        <header className="nma-card__head">
          <h2>{project ? "Edit project" : "New project"}</h2>
          <button aria-label="Close" className="nma-iconbtn" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>
        <div className="nma-stack">
          <Field label="Name">
            <input autoFocus maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Client or project name" value={name} />
          </Field>
          <Field label="Description">
            <textarea onChange={(e) => setDescription(e.target.value)} rows={3} value={description} />
          </Field>
          <div className="nma-cols nma-cols--2">
            <Field label="Category">
              <input maxLength={40} onChange={(e) => setCategory(e.target.value)} placeholder="Website, marketing, client…" value={category} />
            </Field>
            <Field label="Due date">
              <input onChange={(e) => setDue(e.target.value)} type="date" value={due} />
            </Field>
          </div>
          <Field label="Colour">
            <select onChange={(e) => setColor(e.target.value as ProjectColor)} value={color}>
              {colors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="nma-editor__foot">
          <span />
          <div className="nma-row-actions">
            <button className="nma-btn" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="nma-btn nma-btn--primary" disabled={busy} type="submit">
              {busy ? "Saving…" : project ? "Save project" : "Create project"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function ProjectsPage() {
  const { projects, projectsReady, tasks, loading, deleteProject } = useAdminData();
  const { remove } = useBookmarks();
  const toast = useToast();
  const [modal, setModal] = useState<{ project: Project | null } | null>(null);
  const [doomed, setDoomed] = useState<Project | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const loose = tasks.filter((t) => !t.project_id);

  const stats = (id: string | null) => {
    const own = tasks.filter((t) => (t.project_id ?? null) === id);
    const done = own.filter((t) => t.status === "done").length;
    const overdue = own.filter((t) => t.status !== "done" && t.due_date && t.due_date < today).length;
    return { total: own.length, done, overdue };
  };

  const progress = ({ total, done, overdue }: ReturnType<typeof stats>) => (
    <>
      <span className="nma-tbar">
        <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </span>
      <small>
        {done} of {total} done
        {overdue ? <b> · {overdue} overdue</b> : null}
      </small>
    </>
  );

  return (
    <>
      <div className="nma-pagehead">
        <div>
          <h1>
            Projects <span className="nma-count">{projects.length}</span>
          </h1>
          <p>Open a project to manage its tasks.</p>
        </div>
        <div className="nma-pagehead__actions">
          <Link className="nma-btn" to="/admin/tasks">
            <ListChecks size={16} /> All tasks
          </Link>
          {projectsReady ? (
            <button className="nma-btn nma-btn--primary" onClick={() => setModal({ project: null })} type="button">
              <Plus size={18} weight="bold" /> New project
            </button>
          ) : null}
        </div>
      </div>

      {!loading && !projectsReady ? (
        <div className="nma-card nma-empty">
          <p>
            Projects aren&rsquo;t set up yet. In Supabase, open the SQL Editor, run <b>app/supabase/projects.sql</b>, then reload this page. Your tasks are
            still under All tasks.
          </p>
        </div>
      ) : (
        <div className="nma-projects">
          {projects.map((p) => (
            <article className="nma-project" key={p.id}>
              <Link className="nma-project__open" params={{ projectId: p.id }} to="/admin/projects/$projectId">
                <span className={`nma-dot nma-dot--${p.color}`} />
                <b>{p.name}</b>
                <p>{p.description || "No description"}</p>
                {progress(stats(p.id))}
              </Link>
              <div className="nma-project__tools">
                <button aria-label={`Edit ${p.name}`} className="nma-iconbtn" onClick={() => setModal({ project: p })} type="button">
                  <PencilSimple size={15} />
                </button>
                <button aria-label={`Delete ${p.name}`} className="nma-iconbtn" onClick={() => setDoomed(p)} type="button">
                  <Trash size={15} />
                </button>
              </div>
            </article>
          ))}
          {loose.length ? (
            <article className="nma-project">
              <Link className="nma-project__open" params={{ projectId: "none" }} to="/admin/projects/$projectId">
                <span className="nma-dot nma-dot--grey" />
                <b>No project</b>
                <p>Tasks not filed under a project yet. Open one to choose its project.</p>
                {progress(stats(null))}
              </Link>
            </article>
          ) : null}
          {projects.length === 0 && !loading ? <p className="nma-empty">No projects yet. Click New project to create your first one.</p> : null}
        </div>
      )}

      {modal ? <ProjectModal onClose={() => setModal(null)} project={modal.project} /> : null}
      <Confirm
        action="Delete project"
        onCancel={() => setDoomed(null)}
        onConfirm={() => {
          if (!doomed) return;
          const { id } = doomed;
          setDoomed(null);
          void deleteProject(id)
            .then(() => {
              remove(`project:${id}`);
              toast("Project deleted.");
            })
            .catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not delete.", "err"));
        }}
        open={Boolean(doomed)}
        text="The project is removed. Its tasks are kept and move to No project."
        title={`Delete ${doomed?.name ?? "this project"}?`}
      />
    </>
  );
}
