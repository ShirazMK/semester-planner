import { useEffect, useState } from "react";
import { todayIso } from "../lib/stats";

/** Today's date, updated after midnight if the tab stays open. */
export function useToday(): string {
  const [today, setToday] = useState(todayIso);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(todayIso()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return today;
}
