import { useEffect, useRef } from "react";
import type { Notice } from "../lib/notices";

interface NoticeBoardProps {
  notices: Notice[];
  seen: ReadonlySet<string>;
  onSeen: (id: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * A building-site notice board: a slim strip under the header that opens
 * into pinned paper notes. Never a pop-up: it waits until you look.
 */
export function NoticeBoard({
  notices,
  seen,
  onSeen,
  open,
  onOpenChange,
}: NoticeBoardProps) {
  const unread = notices.filter((n) => !seen.has(n.id));
  const urgent = unread.some((n) => n.urgent);
  const boardRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  /** The clicked button disappears, so keep keyboard focus on the board */
  function fileAway(id: string) {
    const buttons = [
      ...(boardRef.current?.querySelectorAll<HTMLButtonElement>(
        ".note__got-it",
      ) ?? []),
    ];
    const index = buttons.findIndex((b) => b.dataset.id === id);
    const next = buttons[index + 1] ?? buttons[index - 1];
    onSeen(id);
    requestAnimationFrame(() => (next ?? toggleRef.current)?.focus());
  }

  // Opened from the header stamp: bring the notes into view
  useEffect(() => {
    if (open)
      boardRef.current?.scrollIntoView?.({
        block: "nearest",
        behavior: "smooth",
      });
  }, [open]);

  if (unread.length === 0 && !open) return null;

  const first = unread[0];
  const more = unread.length - 1;

  return (
    <section
      id="notices"
      className={`notices${urgent ? " notices--urgent" : ""}`}
      aria-labelledby="notices-title"
    >
      <div className="notice-strip">
        <h2 className="notice-strip__sign" id="notices-title">
          Site notice
        </h2>
        <p className="notice-strip__text">
          {first ? (
            <>
              <strong>{first.title}</strong>
              {more > 0 && (
                <span className="notice-strip__more"> · {more} more</span>
              )}
            </>
          ) : (
            <strong>All caught up</strong>
          )}
        </p>
        <button
          type="button"
          ref={toggleRef}
          className="button button--ghost notice-strip__toggle"
          aria-expanded={open}
          aria-controls="notice-notes"
          onClick={() => onOpenChange(!open)}
        >
          {open ? "Close" : unread.length === 1 ? "Read" : "Read all"}
        </button>
      </div>

      <div
        className="notice-board"
        id="notice-notes"
        ref={boardRef}
        hidden={!open}
      >
        <ul className="notes">
          {notices.map((notice) => {
            const done = seen.has(notice.id);
            return (
              <li
                key={notice.id}
                className={`note${notice.urgent ? " note--urgent" : ""}${done ? " note--seen" : ""}`}
              >
                <span className="note__tape" aria-hidden="true" />
                <h3 className="note__title">
                  {notice.urgent && (
                    <>
                      <span className="visually-hidden">Urgent:</span>{" "}
                    </>
                  )}
                  {notice.title}
                </h3>
                {notice.body && <p className="note__body">{notice.body}</p>}
                <p className="note__from">{notice.from}</p>
                {done ? (
                  <span className="note__stamp">Noted</span>
                ) : (
                  <button
                    type="button"
                    className="note__got-it"
                    data-id={notice.id}
                    onClick={() => fileAway(notice.id)}
                  >
                    Got it
                    <span className="visually-hidden">: {notice.title}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

interface NoticeStampProps {
  count: number;
  urgent: boolean;
  onOpen: () => void;
}

/** The unread count in the header: a small rubber stamp, not a red bell. */
export function NoticeStamp({ count, urgent, onOpen }: NoticeStampProps) {
  if (count === 0) return null;
  return (
    <button
      type="button"
      className={`notice-stamp${urgent ? " notice-stamp--urgent" : ""}`}
      onClick={onOpen}
      aria-label={`${count} unread ${count === 1 ? "notice" : "notices"}`}
      title="Site notices"
    >
      <span aria-hidden="true">{count}</span>
    </button>
  );
}
