import { useState, type FormEvent } from "react";
import { EMPTY_FORM, type ModuleFormValues } from "../lib/formValues";
import { STATUSES, STATUS_LABELS, type ModuleInput } from "../types";

interface ModuleFormProps {
  initial?: ModuleFormValues;
  submitLabel: string;
  onSubmit: (input: ModuleInput) => void;
  onCancel: () => void;
}

export function ModuleForm({
  initial = EMPTY_FORM,
  submitLabel,
  onSubmit,
  onCancel,
}: ModuleFormProps) {
  const [values, setValues] = useState<ModuleFormValues>(initial);

  function set<K extends keyof ModuleFormValues>(
    key: K,
    value: ModuleFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({
      name: values.name.trim(),
      ects: Number(values.ects),
      semester: Number(values.semester),
      status: values.status,
      grade:
        values.status === "passed" && values.grade
          ? Number(values.grade)
          : undefined,
      examDate: values.examDate || undefined,
    });
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="module-name">Module name</label>
        <input
          id="module-name"
          data-autofocus
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Linear Algebra"
          autoComplete="off"
        />
      </div>

      <div className="form__row">
        <div className="field">
          <label htmlFor="module-ects">ECTS</label>
          <input
            id="module-ects"
            type="number"
            inputMode="decimal"
            step="0.5"
            value={values.ects}
            onChange={(e) => set("ects", e.target.value)}
            placeholder="5"
          />
        </div>
        <div className="field">
          <label htmlFor="module-semester">Semester</label>
          <input
            id="module-semester"
            type="number"
            inputMode="numeric"
            value={values.semester}
            onChange={(e) => set("semester", e.target.value)}
          />
        </div>
      </div>

      <fieldset className="field segmented">
        <legend>Status</legend>
        <div className="segmented__options">
          {STATUSES.map((status) => (
            <label
              key={status}
              className={`segmented__option segmented__option--${status}`}
            >
              <input
                type="radio"
                name="status"
                value={status}
                checked={values.status === status}
                onChange={() => set("status", status)}
              />
              <span>{STATUS_LABELS[status]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form__row">
        <div className="field">
          <label htmlFor="module-grade">Grade</label>
          <input
            id="module-grade"
            type="number"
            inputMode="decimal"
            step="0.1"
            value={values.grade}
            onChange={(e) => set("grade", e.target.value)}
            placeholder="1.0 – 5.0"
            disabled={values.status !== "passed"}
          />
        </div>
        <div className="field">
          <label htmlFor="module-exam">Exam date</label>
          <input
            id="module-exam"
            type="date"
            value={values.examDate}
            onChange={(e) => set("examDate", e.target.value)}
          />
        </div>
      </div>

      <div className="form__actions">
        <button
          type="button"
          className="button button--ghost"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button type="submit" className="button button--primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
