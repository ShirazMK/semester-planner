import { useState } from "react";
import { TERMS, type ExamOfficeId } from "../data/tuBraunschweig";
import { useToday } from "../hooks/useToday";
import { buildCalendar, calendarEntries } from "../lib/ics";
import type { Module } from "../types";

interface CalendarButtonProps {
  modules: Module[];
  office: ExamOfficeId | null;
}

/** Downloads exams and deadlines as an .ics file. Made in the browser; nothing is sent anywhere. */
export function CalendarButton({ modules, office }: CalendarButtonProps) {
  const today = useToday();
  const [message, setMessage] = useState("");
  const entries = calendarEntries(TERMS, modules, office, today);

  function download() {
    const blob = new Blob([buildCalendar(entries)], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "semester-planner.ics";
    link.click();
    URL.revokeObjectURL(url);
    setMessage(
      `Downloaded ${entries.length} dates. Open the file to add them to your calendar.`,
    );
  }

  return (
    <div className="calendar-button">
      <button
        type="button"
        className="button button--ghost"
        onClick={download}
        disabled={entries.length === 0}
        aria-describedby="calendar-hint"
      >
        <span aria-hidden="true" className="calendar-button__icon">
          <span>{new Date(`${today}T00:00:00`).getDate()}</span>
        </span>
        Add to calendar
      </button>
      <span className="visually-hidden" id="calendar-hint">
        Downloads an .ics file with your exams and deadlines, with reminders a
        week and a day before.
      </span>
      <span className="visually-hidden" role="status">
        {message}
      </span>
    </div>
  );
}
