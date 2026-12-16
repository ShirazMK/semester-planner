import { useEffect, useRef, useState, type DragEvent } from "react";
import { MAX_SEMESTER, SEMESTER_ECTS } from "../lib/planner";
import { groupBySemester } from "../lib/stats";
import type { Module } from "../types";
import { ModuleBrick } from "./ModuleBrick";

interface SemesterBoardProps {
  modules: Module[];
  onEdit: (module: Module) => void;
  onDelete: (module: Module) => void;
  /** Moves a module to another semester (#62) */
  onMove?: (module: Module, semester: number) => void;
  /** Modules with an unseen cancelled session */
  gaps?: ReadonlySet<string>;
}

export function SemesterBoard({
  modules,
  onEdit,
  onDelete,
  onMove,
  gaps,
}: SemesterBoardProps) {
  const groups = groupBySemester(modules);
  const [dragging, setDragging] = useState<Module | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [moved, setMoved] = useState<{ id: string; text: string } | null>(null);

  // A moved brick is drawn again in its new semester: keep the keyboard on it
  const refocus = useRef<{ id: string; semester: number } | null>(null);
  useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    const module = modules.find((m) => m.id === target.id);
    if (module?.semester !== target.semester) return;
    refocus.current = null;
    document
      .querySelector<HTMLElement>(`[data-brick="${CSS.escape(target.id)}"]`)
      ?.focus();
  }, [modules]);

  function move(module: Module, semester: number) {
    if (!onMove || semester === module.semester) return;
    onMove(module, semester);
    if (document.activeElement?.closest(".brick"))
      refocus.current = { id: module.id, semester };
    setMoved({
      id: module.id,
      text: `Moved ${module.name} to semester ${semester}.`,
    });
  }

  const last = Math.max(0, ...groups.map((g) => g.semester));
  const next = last < MAX_SEMESTER ? last + 1 : null;

  const dropProps = (semester: number) =>
    onMove
      ? {
          onDragOver: (e: DragEvent) => {
            if (!dragging) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (over !== semester) setOver(semester);
          },
          onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null))
              setOver(null);
          },
          onDrop: (e: DragEvent) => {
            e.preventDefault();
            if (dragging) move(dragging, semester);
            setDragging(null);
            setOver(null);
          },
        }
      : {};

  return (
    <>
      <ol
        className={`semesters${dragging ? " semesters--dragging" : ""}`}
        aria-label="Modules by semester"
      >
        {groups.map((group) => {
          const isOver = over === group.semester;
          // While dragging, show the load the semester would have
          const load =
            isOver && dragging && dragging.semester !== group.semester
              ? Math.round((group.ects + dragging.ects) * 10) / 10
              : group.ects;
          const heavy = load > SEMESTER_ECTS;
          return (
            <li
              key={group.semester}
              className={`semester${isOver ? " semester--over" : ""}`}
              {...dropProps(group.semester)}
            >
              <h3 className="semester__label">
                <span>Semester</span>
                <strong>{group.semester}</strong>
              </h3>
              <ul
                className="course"
                aria-label={`Semester ${group.semester} modules`}
              >
                {group.modules.map((module) => (
                  <ModuleBrick
                    key={module.id}
                    module={module}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onMove={onMove ? move : undefined}
                    onDragStart={setDragging}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    gap={gaps?.has(module.id) ?? false}
                  />
                ))}
              </ul>
              <p
                className={`semester__total${heavy ? " semester__total--over" : ""}`}
              >
                <strong>{load}</strong>
                <span>
                  / {SEMESTER_ECTS} ECTS{heavy ? " · heavy" : ""}
                </span>
              </p>
            </li>
          );
        })}
        {dragging && next !== null && (
          <li
            className={`semester semester--new${over === next ? " semester--over" : ""}`}
            {...dropProps(next)}
          >
            <h3 className="semester__label">
              <span>Semester</span>
              <strong>{next}</strong>
            </h3>
            <p className="semester__drop">Drop here for a new semester</p>
          </li>
        )}
      </ol>
      <p className="visually-hidden" role="status">
        {moved?.text ?? ""}
      </p>
    </>
  );
}
