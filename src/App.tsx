import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import {
  MODULES_KEY,
  parseModules,
  parseTarget,
  TARGET_KEY,
} from "./lib/storage";
import { ProgressPanel } from "./components/ProgressPanel";
import { ExamTickets } from "./components/ExamTickets";
import { AccountButton } from "./components/AccountButton";
import { AccountDialog } from "./components/AccountDialog";
import { useAuth } from "./hooks/useAuth";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Dialog } from "./components/Dialog";
import { Header } from "./components/Header";
import { SemesterBoard } from "./components/SemesterBoard";
import { ModuleForm } from "./components/ModuleForm";
import { toFormValues } from "./lib/formValues";
import { newId } from "./lib/id";
import type { Module, ModuleInput } from "./types";

const NO_MODULES: Module[] = [];

type Editing = { mode: "add" } | { mode: "edit"; module: Module } | null;

function App() {
  const [modules, setModules, storageProblem] = useLocalStorage(
    MODULES_KEY,
    NO_MODULES,
    parseModules,
  );
  const [target, setTarget] = useLocalStorage(TARGET_KEY, 180, parseTarget);
  const auth = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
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
      <Header onAdd={() => setEditing({ mode: "add" })}>
        <AccountButton auth={auth} onClick={() => setAccountOpen(true)} />
      </Header>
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

        <div className="dashboard">
          <ProgressPanel
            modules={modules}
            target={target}
            onTargetChange={setTarget}
          />
          <ExamTickets modules={modules} />
        </div>

        <section className="board" aria-labelledby="board-title">
          <div className="board__header">
            <div>
              <h2 id="board-title">Your semesters</h2>
              <p>Click a brick to edit it. A full semester is about 30 ECTS.</p>
            </div>
          </div>
          <SemesterBoard
            modules={modules}
            onEdit={(m) => setEditing({ mode: "edit", module: m })}
            onDelete={setDeleting}
          />
        </section>
        {storageProblem && (
          <p className="form-alert" role="status">
            {storageProblem === "blocked"
              ? "Your browser blocks storage, so changes are lost when you close this tab."
              : "Your browser storage is full, so the latest changes are not saved."}
          </p>
        )}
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

      <AccountDialog
        open={accountOpen}
        auth={auth}
        onClose={() => setAccountOpen(false)}
      />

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
