import { groupBySemester } from "../lib/stats";
import type { Module } from "../types";
import { ModuleBrick } from "./ModuleBrick";

interface SemesterBoardProps {
  modules: Module[];
  onEdit: (module: Module) => void;
  onDelete: (module: Module) => void;
  /** Modules with an unseen cancelled session */
  gaps?: ReadonlySet<string>;
}

/** A normal full-time semester */
const SEMESTER_ECTS = 30;

export function SemesterBoard({
  modules,
  onEdit,
  onDelete,
  gaps,
}: SemesterBoardProps) {
  const groups = groupBySemester(modules);

  return (
    <ol className="semesters" aria-label="Modules by semester">
      {groups.map((group) => {
        const over = group.ects > SEMESTER_ECTS;
        return (
          <li key={group.semester} className="semester">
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
                  gap={gaps?.has(module.id) ?? false}
                />
              ))}
            </ul>
            <p
              className={`semester__total${over ? " semester__total--over" : ""}`}
            >
              <strong>{group.ects}</strong>
              <span>
                / {SEMESTER_ECTS} ECTS{over ? " · heavy" : ""}
              </span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
