import type { SupabaseClient } from "@supabase/supabase-js";
import type { Module } from "../types";
import { parseModules } from "./storage";

/** A row of the modules table, as Supabase returns it. */
export interface ModuleRow {
  id: string;
  name: string;
  ects: number | string;
  semester: number;
  status: string;
  grade: number | string | null;
  exam_date: string | null;
  /** Missing on databases set up before this column existed */
  registered?: boolean | null;
  /** Missing on databases set up before #64 */
  study_days?: number | null;
}

const COLUMNS =
  "id, name, ects, semester, status, grade, exam_date, registered, study_days";

/** Database row → module. Postgres numerics may arrive as strings. */
export function rowToModule(row: ModuleRow): Module | null {
  const [module] = parseModules([
    {
      id: row.id,
      name: row.name,
      ects: Number(row.ects),
      semester: Number(row.semester),
      status: row.status,
      ...(row.grade !== null && { grade: Number(row.grade) }),
      ...(row.exam_date !== null && { examDate: row.exam_date }),
      ...(row.registered === true && { registered: true }),
      ...(typeof row.study_days === "number" && {
        studyDays: row.study_days,
      }),
    },
  ]);
  return module ?? null;
}

/** Module → database row (user_id is filled in by the database). */
export function moduleToRow(module: Module): ModuleRow {
  return {
    id: module.id,
    name: module.name,
    ects: module.ects,
    semester: module.semester,
    status: module.status,
    grade: module.grade ?? null,
    exam_date: module.examDate ?? null,
    registered: module.registered === true,
    study_days: module.studyDays ?? null,
  };
}

export async function fetchModules(client: SupabaseClient): Promise<Module[]> {
  const { data, error } = await client
    .from("modules")
    .select(COLUMNS)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data as ModuleRow[])
    .map(rowToModule)
    .filter((m): m is Module => m !== null);
}

export async function insertModules(
  client: SupabaseClient,
  modules: Module[],
): Promise<void> {
  if (modules.length === 0) return;
  const { error } = await client
    .from("modules")
    .insert(modules.map(moduleToRow));
  if (error) throw new Error(error.message);
}

export async function updateModule(
  client: SupabaseClient,
  module: Module,
): Promise<void> {
  const { id, ...row } = moduleToRow(module);
  const { error } = await client.from("modules").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteModule(
  client: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await client.from("modules").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
