import { describe, expect, it } from "vitest";
import { EMPTY_FORM, type ModuleFormValues } from "./formValues";
import { isIsoDate, parseNumber, validateModule } from "./validate";

const valid: ModuleFormValues = {
  ...EMPTY_FORM,
  name: "  Linear Algebra ",
  ects: "8",
  semester: "2",
  status: "passed",
  grade: "1,7",
  examDate: "2027-02-14",
};

function errorsFor(values: Partial<ModuleFormValues>) {
  const result = validateModule({ ...valid, ...values });
  return result.ok ? {} : result.errors;
}

describe("parseNumber", () => {
  it("accepts a dot or a comma", () => {
    expect(parseNumber("7.5")).toBe(7.5);
    expect(parseNumber("7,5")).toBe(7.5);
  });
  it("returns null for empty or non-numbers", () => {
    expect(parseNumber("  ")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
  });
});

describe("isIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("14.02.2027")).toBe(false);
  });
});

describe("validateModule", () => {
  it("turns valid input into a module", () => {
    expect(validateModule(valid)).toEqual({
      ok: true,
      value: {
        name: "Linear Algebra",
        ects: 8,
        semester: 2,
        status: "passed",
        grade: 1.7,
        examDate: "2027-02-14",
      },
    });
  });

  it("requires a name", () => {
    expect(errorsFor({ name: "   " }).name).toBeDefined();
  });

  it("requires positive ECTS", () => {
    expect(errorsFor({ ects: "" }).ects).toBeDefined();
    expect(errorsFor({ ects: "0" }).ects).toBeDefined();
    expect(errorsFor({ ects: "-5" }).ects).toBeDefined();
    expect(errorsFor({ ects: "2.5" }).ects).toBeUndefined();
  });

  it("keeps the semester between 1 and 12", () => {
    expect(errorsFor({ semester: "0" }).semester).toBeDefined();
    expect(errorsFor({ semester: "13" }).semester).toBeDefined();
    expect(errorsFor({ semester: "1.5" }).semester).toBeDefined();
    expect(errorsFor({ semester: "12" }).semester).toBeUndefined();
  });

  it("keeps the grade between 1.0 and 5.0", () => {
    expect(errorsFor({ grade: "0.7" }).grade).toBeDefined();
    expect(errorsFor({ grade: "5.3" }).grade).toBeDefined();
    expect(errorsFor({ grade: "5.0" }).grade).toBeUndefined();
    expect(errorsFor({ grade: "" }).grade).toBeUndefined();
  });

  it("ignores the grade unless the module is passed", () => {
    const result = validateModule({ ...valid, status: "planned", grade: "9" });
    expect(result.ok && result.value.grade).toBe(undefined);
  });

  it("rejects broken exam dates", () => {
    expect(errorsFor({ examDate: "2027-13-01" }).examDate).toBeDefined();
  });

  it("reports every problem at once", () => {
    expect(
      Object.keys(errorsFor({ name: "", ects: "0", semester: "20" })),
    ).toEqual(["name", "ects", "semester"]);
  });
});

describe("registration status", () => {
  it("keeps it for modules not passed yet", () => {
    const result = validateModule({
      ...valid,
      status: "in-progress",
      registered: true,
    });
    expect(result.ok && result.value.registered).toBe(true);
  });

  it("drops it for passed modules and when not ticked", () => {
    const passed = validateModule({ ...valid, registered: true });
    expect(passed.ok && "registered" in passed.value).toBe(false);
    const open = validateModule({ ...valid, status: "planned" });
    expect(open.ok && "registered" in open.value).toBe(false);
  });
});
