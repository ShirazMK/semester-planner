import { useState } from "react";
import { AccountButton } from "./components/AccountButton";
import { AccountDialog } from "./components/AccountDialog";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Dialog } from "./components/Dialog";
import { ExamTickets } from "./components/ExamTickets";
import { ImportBanner } from "./components/ImportBanner";
import { BuildStamp } from "./components/BuildStamp";
import { degreeProgress } from "./lib/stats";
import { EmptyState, ErrorState, LoadingState } from "./components/States";
import { sampleModules } from "./lib/sample";
import { Header } from "./components/Header";
import { ModuleForm } from "./components/ModuleForm";
import { ProgressPanel } from "./components/ProgressPanel";
import { SemesterBoard } from "./components/SemesterBoard";
import { useAuth } from "./hooks/useAuth";
import { useTheme } from "./hooks/useTheme";
import { useExamOffice } from "./hooks/useExamOffice";
import { SemesterTimeline } from "./components/SemesterTimeline";
import { Checklist } from "./components/Checklist";
import { DocumentsPanel } from "./components/DocumentsPanel";
import { NoticeBoard, NoticeStamp } from "./components/NoticeBoard";
import { TERMS } from "./data/tuBraunschweig";
import { useToday } from "./hooks/useToday";
import { gapModules, localNotices, sortNotices } from "./lib/notices";
import { StudipPanel } from "./components/StudipPanel";
import { RemindersPanel } from "./components/RemindersPanel";
import { GradeSimulator } from "./components/GradeSimulator";
import { BalanceDialog } from "./components/BalanceDialog";
import { balancePlan, studyPeriodHint } from "./lib/planner";
import { useReminders } from "./hooks/useReminders";
import { isIos, useInstallPrompt } from "./hooks/useInstallPrompt";
import { vapidPublicKey } from "./lib/remotePush";
import { useStudip } from "./hooks/useStudip";
import { studipNotices } from "./lib/studipNotices";
import { accountsEnabled } from "./lib/supabase";
import type { ChecklistItem } from "./lib/checklist";
import { useChecklist } from "./hooks/useChecklist";
import { ThemeToggle } from "./components/ThemeToggle";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useModules } from "./hooks/useModules";
import { toFormValues } from "./lib/formValues";
import {
  IMPORT_DISMISSED_KEY,
  NOTICES_SEEN_KEY,
  parseStringList,
  parseTarget,
  TARGET_KEY,
} from "./lib/storage";
import type { Module, ModuleInput } from "./types";

const NO_IDS: string[] = [];

type Editing = { mode: "add" } | { mode: "edit"; module: Module } | null;

function App() {
  const auth = useAuth();
  const { choice, theme, cycle } = useTheme();
  const [examOffice, setExamOffice] = useExamOffice();
  const checklist = useChecklist(auth.status, auth.user);
  const studip = useStudip(auth.status, auth.user);
  const store = useModules(auth.status, auth.user);
  const [target, setTarget] = useLocalStorage(TARGET_KEY, 180, parseTarget);
  const [dismissedImports, setDismissedImports] = useLocalStorage(
    IMPORT_DISMISSED_KEY,
    NO_IDS,
    parseStringList,
  );
  const [accountOpen, setAccountOpen] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Module | null>(null);
  const [balancing, setBalancing] = useState(false);
  const { modules } = store;
  const today = useToday();
  const [seenNotices, setSeenNotices] = useLocalStorage(
    NOTICES_SEEN_KEY,
    NO_IDS,
    parseStringList,
  );
  const [noticesOpen, setNoticesOpen] = useState(false);
  const seen = new Set(seenNotices);
  const notices =
    store.status === "ready"
      ? sortNotices([
          ...studipNotices(studip.changes, modules, today),
          ...localNotices(TERMS, modules, examOffice, checklist.done, today),
        ])
      : [];
  const unreadNotices = notices.filter((n) => !seen.has(n.id));
  const reminders = useReminders({
    terms: TERMS,
    modules,
    office: examOffice,
    done: checklist.done,
    ready: store.status === "ready",
    today,
    authStatus: auth.status,
    user: auth.user,
  });
  const install = useInstallPrompt();

  const offerImport =
    store.source === "account" &&
    store.status === "ready" &&
    store.localModules.length > 0 &&
    auth.user !== null &&
    !dismissedImports.includes(auth.user.id);

  async function moveLocalIntoAccount() {
    await store.importIntoAccount(store.localModules);
    store.clearLocal();
  }

  function save(input: ModuleInput) {
    if (editing?.mode === "edit") store.update(editing.module.id, input);
    else store.add(input);
    setEditing(null);
  }

  function moveModule(module: Module, semester: number) {
    const { id, ...input } = module;
    store.update(id, { ...input, semester });
  }

  const moves = balancing ? balancePlan(modules) : [];
  function applyBalance() {
    moves.forEach((m) => moveModule(m.module, m.to));
    setBalancing(false);
  }
  const periodHint = studyPeriodHint(modules, target);

  function confirmDelete() {
    if (deleting) store.remove(deleting.id);
    setDeleting(null);
  }

  /** A registration lives on its module (and shows on its brick); the fee in the checklist. */
  function toggleChecklistItem(item: ChecklistItem) {
    if (item.kind === "registration" && item.module) {
      const { id, registered, ...input } = item.module;
      store.update(id, registered ? input : { ...input, registered: true });
    } else {
      checklist.toggle(item.id);
    }
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to your planner
      </a>
      <Header onAdd={() => setEditing({ mode: "add" })}>
        <NoticeStamp
          count={unreadNotices.length}
          urgent={unreadNotices.some((n) => n.urgent)}
          onOpen={() => setNoticesOpen(true)}
        />
        <ThemeToggle choice={choice} theme={theme} onCycle={cycle} />
        <AccountButton auth={auth} onClick={() => setAccountOpen(true)} />
      </Header>

      <main className="page" id="main" tabIndex={-1}>
        <NoticeBoard
          notices={notices}
          seen={seen}
          onSeen={(id) => setSeenNotices((ids) => [...ids, id])}
          open={noticesOpen}
          onOpenChange={setNoticesOpen}
        />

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
          {store.status === "ready" && modules.length > 0 && (
            <BuildStamp percent={degreeProgress(modules, target).percent} />
          )}
        </section>

        {store.status === "loading" && <LoadingState />}

        {store.status === "error" && (
          <ErrorState message={store.loadError} onRetry={store.retry} />
        )}

        {offerImport && (
          <ImportBanner
            count={store.localModules.length}
            onMove={moveLocalIntoAccount}
            onDismiss={() =>
              setDismissedImports((ids) => [...ids, auth.user!.id])
            }
          />
        )}

        {store.status === "ready" && modules.length === 0 && (
          <EmptyState
            onAdd={() => setEditing({ mode: "add" })}
            onTrySample={() => sampleModules().forEach(store.add)}
          />
        )}

        {store.status === "ready" && modules.length > 0 && (
          <>
            <div className="dashboard">
              <ProgressPanel
                modules={modules}
                target={target}
                onTargetChange={setTarget}
                today={today}
              />
              <ExamTickets
                modules={modules}
                office={examOffice}
                onStudyDaysChange={(m, studyDays) => {
                  const { id, ...input } = m;
                  store.update(id, { ...input, studyDays });
                }}
              />
            </div>
            <GradeSimulator modules={modules} />
          </>
        )}

        {store.status === "ready" && (
          <>
            <SemesterTimeline
              modules={modules}
              office={examOffice}
              onOfficeChange={setExamOffice}
            />
            <Checklist
              modules={modules}
              office={examOffice}
              done={checklist.done}
              onToggle={toggleChecklistItem}
              error={checklist.error}
            />
            <RemindersPanel
              reminders={reminders}
              install={install}
              ios={isIos()}
              pushConfigured={accountsEnabled && vapidPublicKey !== null}
              signedIn={auth.status === "signed-in"}
              onLogIn={() => setAccountOpen(true)}
              today={today}
            />
            <DocumentsPanel />
            <StudipPanel
              studip={studip}
              accountsEnabled={accountsEnabled}
              onLogIn={() => setAccountOpen(true)}
            />
          </>
        )}

        {store.status === "ready" && modules.length > 0 && (
          <>
            <section className="board" aria-labelledby="board-title">
              <div className="board__header">
                <div>
                  <h2 id="board-title">Your semesters</h2>
                  <p>
                    Click a brick to edit it. Drag it to another semester, or
                    press Alt + ↑/↓ on it. A full semester is about 30 ECTS.
                  </p>
                </div>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => setBalancing(true)}
                >
                  ⚖ Balance my plan
                </button>
              </div>
              {periodHint && (
                <p className="board__hint" role="note">
                  {periodHint}
                </p>
              )}
              <SemesterBoard
                modules={modules}
                onEdit={(m) => setEditing({ mode: "edit", module: m })}
                onDelete={setDeleting}
                onMove={moveModule}
                gaps={gapModules(notices, seen)}
              />
            </section>
          </>
        )}

        {store.source === "local" && store.storageProblem && (
          <p className="form-alert" role="status">
            {store.storageProblem === "blocked"
              ? "Your browser blocks storage, so changes are lost when you close this tab."
              : "Your browser storage is full, so the latest changes are not saved."}
          </p>
        )}
      </main>

      <footer className="footer">
        {store.source === "account"
          ? "Saved in your account."
          : "Saved in this browser. Nothing leaves your device."}{" "}
        Made by Chiraz Mejhed ·{" "}
        <a href="https://github.com/ShirazMK/semester-planner">
          Source on GitHub
        </a>
      </footer>

      {store.saveError && (
        <div className="toast" role="alert">
          <span>{store.saveError}</span>
          <button
            type="button"
            className="icon-button"
            onClick={store.dismissSaveError}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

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

      <BalanceDialog
        open={balancing}
        modules={modules}
        moves={moves}
        onApply={applyBalance}
        onCancel={() => setBalancing(false)}
      />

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
