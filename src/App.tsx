import { useState } from "react";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Dialog } from "./components/Dialog";
import { Header } from "./components/Header";
import { ModuleBrick } from "./components/ModuleBrick";
import { ModuleForm } from "./components/ModuleForm";
import { toFormValues } from "./lib/formValues";
import { newId } from "./lib/id";
import type { Module, ModuleInput } from "./types";

type Editing = { mode: "add" } | { mode: "edit"; module: Module } | null;

function App() {
  const [modules, setModules] = useState<Module[]>([]);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Module | null>(null);

  function save(input: ModuleInput) {
    if (editing?.mode === "edit") {
      const id = editing.module.id;
      setModules((list) =>
        list.map((m) => (m.id === id ? { ...input, id } : m)),
      );
    } else {
      setModules((list) => [...list, { ...input, id: newId() }]);
    }
    setEditing(null);
  }

  function confirmDelete() {
    if (!deleting) return;
    setModules((list) => list.filter((m) => m.id !== deleting.id));
    setDeleting(null);
  }

  return (
    <>
      <Header onAdd={() => setEditing({ mode: "add" })} />
      <main className="page">
        <section className="hero">
          <div>
            <h1>
              Build your degree <em>brick by brick</em>
            </h1>
            <p>
              Every module is a brick. Its width is its ECTS, its texture shows
              where you are.
            </p>
          </div>
        </section>

        <ul className="course">
          {modules.map((module) => (
            <ModuleBrick
              key={module.id}
              module={module}
              onEdit={(m) => setEditing({ mode: "edit", module: m })}
              onDelete={setDeleting}
            />
          ))}
        </ul>
      </main>

      <Dialog
        open={editing !== null}
        title={editing?.mode === "edit" ? "Edit module" : "Add a module"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <ModuleForm
            key={editing.mode === "edit" ? editing.module.id : "new"}
            initial={
              editing.mode === "edit" ? toFormValues(editing.module) : undefined
            }
            submitLabel={
              editing.mode === "edit" ? "Save changes" : "Add module"
            }
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this module?"
        message={
          deleting ? `“${deleting.name}” will be removed from your plan.` : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

export default App;
