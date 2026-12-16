import type { RemindersStore } from "../hooks/useReminders";
import { EXAM_DAY_CHOICES, shortDate } from "../lib/reminders";

interface RemindersPanelProps {
  reminders: RemindersStore;
  install: { canInstall: boolean; installed: boolean; install: () => void };
  /** iPhone or iPad: installing goes through Safari's share menu */
  ios: boolean;
  /** Accounts and server push are set up for this copy of the planner */
  pushConfigured: boolean;
  signedIn: boolean;
  onLogIn: () => void;
  today: string;
}

const EXAM_DAY_LABELS: Record<number, string> = {
  1: "1 day before",
  3: "3 days before",
  7: "1 week before",
  14: "2 weeks before",
};

/** Turn reminders on, choose when, and see what is coming (#60). */
export function RemindersPanel({
  reminders,
  install,
  ios,
  pushConfigured,
  signedIn,
  onLogIn,
  today,
}: RemindersPanelProps) {
  const { settings, permission, push } = reminders;
  const on = settings.enabled && permission === "granted";
  const next = reminders.upcoming.filter((r) => r.sendOn >= today).slice(0, 3);

  let where: string;
  if (push === "on")
    where =
      "Sent to this device at 9:00 on the day, even when the planner is closed.";
  else if (pushConfigured && !signedIn)
    where =
      "They show when the planner is open. Log in to get them even when it is closed.";
  else where = "They show when the planner is open in this browser.";

  return (
    <section className="panel reminders" aria-labelledby="reminders-title">
      <div className="panel__header">
        <div>
          <h2 className="panel__title" id="reminders-title">
            Reminders
          </h2>
          <p className="panel__hint">
            Deadlines and exams, as notifications on this device
          </p>
        </div>
        <span
          className={`reminders__bell${on ? " reminders__bell--on" : ""}`}
          aria-hidden="true"
        >
          🔔
        </span>
      </div>

      {permission === "unsupported" ? (
        <p className="reminders__note">
          This browser cannot show notifications.
          {ios &&
            !install.installed &&
            " On an iPhone or iPad, add the planner to your home screen first (Share → Add to Home Screen), then open it from there."}
        </p>
      ) : (
        <>
          <label className="switch">
            <input
              type="checkbox"
              id="reminders-on"
              name="reminders-on"
              className="switch__input"
              checked={on}
              disabled={reminders.busy || permission === "denied"}
              onChange={(e) =>
                void (e.target.checked
                  ? reminders.enable()
                  : reminders.disable())
              }
              aria-labelledby="reminders-on-label"
              aria-describedby="reminders-on-hint"
            />
            <span className="switch__track" aria-hidden="true" />
            <span className="switch__text">
              <span className="switch__label" id="reminders-on-label">
                Remind me
              </span>
              <span className="field__hint" id="reminders-on-hint">
                {permission === "denied"
                  ? "Notifications are blocked for this site. Allow them in your browser's site settings, then reload."
                  : "Semester fee, exam registration and your exams"}
              </span>
            </span>
          </label>

          <div className="reminders__row">
            <label htmlFor="reminders-exam-days">Exam reminders</label>
            <select
              id="reminders-exam-days"
              name="reminders-exam-days"
              value={settings.examDays}
              onChange={(e) => reminders.setExamDays(Number(e.target.value))}
            >
              {EXAM_DAY_CHOICES.map((days) => (
                <option key={days} value={days}>
                  {EXAM_DAY_LABELS[days]}
                </option>
              ))}
            </select>
          </div>

          <p className="reminders__note" role="status">
            {on ? where : "Off. Nothing is sent until you turn it on."}
          </p>

          {on && pushConfigured && !signedIn && (
            <button
              type="button"
              className="button button--ghost button--small"
              onClick={onLogIn}
            >
              Log in for reminders when closed
            </button>
          )}
        </>
      )}

      {next.length > 0 && (
        <div className="reminders__next">
          <h3 className="reminders__subtitle">Coming up</h3>
          <ul>
            {next.map((r) => (
              <li key={r.id}>
                <span className="reminders__date">{shortDate(r.sendOn)}</span>
                <span>{r.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="reminders__actions">
        {on && (
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={() => void reminders.sendTest()}
          >
            Send a test reminder
          </button>
        )}
        {install.canInstall && !install.installed && (
          <button
            type="button"
            className="button button--primary button--small"
            onClick={install.install}
          >
            Install the app
          </button>
        )}
      </div>
      {ios && !install.installed && permission !== "unsupported" && (
        <p className="reminders__note">
          On iPhone and iPad, reminders work once the planner is on your home
          screen: Share → Add to Home Screen.
        </p>
      )}

      {reminders.error && (
        <p className="form-alert" role="alert">
          {reminders.error}
        </p>
      )}
    </section>
  );
}
