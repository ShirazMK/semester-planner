import type { ModuleInput } from "../types";

function inDays(days: number, today = new Date()): string {
  const date = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + days,
  );
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** A believable Computer Science Bachelor, halfway through, to try the planner. */
export function sampleModules(today = new Date()): ModuleInput[] {
  return [
    { name: "Analysis I", ects: 9, semester: 1, status: "passed", grade: 2.3 },
    {
      name: "Linear Algebra",
      ects: 8,
      semester: 1,
      status: "passed",
      grade: 1.7,
    },
    {
      name: "Intro to Programming",
      ects: 8,
      semester: 1,
      status: "passed",
      grade: 1.3,
    },
    {
      name: "Academic Writing",
      ects: 3,
      semester: 1,
      status: "passed",
      grade: 1.0,
    },
    {
      name: "Algorithms & Data Structures",
      ects: 10,
      semester: 2,
      status: "passed",
      grade: 2.0,
    },
    {
      name: "Discrete Maths",
      ects: 6,
      semester: 2,
      status: "passed",
      grade: 2.7,
    },
    {
      name: "Computer Architecture",
      ects: 6,
      semester: 2,
      status: "passed",
      grade: 1.7,
    },
    { name: "English B2", ects: 4, semester: 2, status: "passed", grade: 1.3 },
    {
      name: "Statistics",
      ects: 6,
      semester: 3,
      status: "in-progress",
      examDate: inDays(4, today),
    },
    {
      name: "Databases",
      ects: 6,
      semester: 3,
      status: "in-progress",
      examDate: inDays(9, today),
    },
    {
      name: "Software Engineering",
      ects: 9,
      semester: 3,
      status: "in-progress",
      examDate: inDays(23, today),
    },
    {
      name: "Operating Systems",
      ects: 8,
      semester: 3,
      status: "in-progress",
      examDate: inDays(40, today),
    },
    { name: "Theory of Computation", ects: 8, semester: 4, status: "planned" },
    { name: "Web Engineering", ects: 6, semester: 4, status: "planned" },
    {
      name: "Human-Computer Interaction",
      ects: 5,
      semester: 4,
      status: "planned",
    },
    {
      name: "Elective: Machine Learning",
      ects: 7.5,
      semester: 4,
      status: "planned",
    },
    { name: "Team Project", ects: 15, semester: 5, status: "planned" },
    { name: "IT Security", ects: 6, semester: 5, status: "planned" },
    { name: "Internship", ects: 15, semester: 6, status: "planned" },
    { name: "Bachelor Thesis", ects: 12, semester: 6, status: "planned" },
  ];
}
