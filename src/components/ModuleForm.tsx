import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { EMPTY_FORM, type ModuleFormValues } from "../lib/formValues";
import { validateModule, type FieldErrors } from "../lib/validate";
import { STATUSES, STATUS_LABELS, type ModuleInput } from "../types";

interface ModuleFormProps {
  initial?: ModuleFormValues;
  submitLabel: string;
  onSubmit: (input: ModuleInput) => void;
  onCancel: () => void;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (describedBy: string | undefined) => ReactNode;
}

function Field({ id, label, error, hint, children }: FieldProps) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(describedBy || undefined)}
      {hint && !error && (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          <span aria-hidden="true">⚠</span>
          {error}
        </p>
      )}
    </div>
  );
}

export function ModuleForm({
  initial = EMPTY_FORM,
  submitLabel,
  onSubmit,
  onCancel,
}: ModuleFormProps) {
  const [values, setValues] = useState<ModuleFormValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function set<K extends keyof ModuleFormValues>(
    key: K,
    value: ModuleFormValues[K],
  ) {
    const next = { ...values, [key]: value };
    setValues(next);
    // After the first attempt, errors update while typing so they disappear once fixed
    if (submitted) {
      const result = validateModule(next);
      setErrors(result.ok ? {} : result.errors);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const result = validateModule(values);
    if (result.ok) {
      onSubmit(result.value);
      return;
    }
    setErrors(result.errors);
    // Send keyboard and screen reader users straight to the first problem
    requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    });
  }

  const invalid = (key: keyof ModuleFormValues) =>
    errors[key] ? true : undefined;

  return (
    <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
      <Field id="module-name" label="Module name" error={errors.name}>
        {(describedBy) => (
          <input
            id="module-name"
            data-autofocus
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Linear Algebra"
            autoComplete="off"
            aria-invalid={invalid("name")}
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <div className="form__row">
        <Field id="module-ects" label="ECTS" error={errors.ects}>
          {(describedBy) => (
            <input
              id="module-ects"
              inputMode="decimal"
              value={values.ects}
              onChange={(e) => set("ects", e.target.value)}
              placeholder="5"
              aria-invalid={invalid("ects")}
              aria-describedby={describedBy}
            />
          )}
        </Field>
        <Field
          id="module-semester"
          label="Semester"
          error={errors.semester}
          hint="1 to 12"
        >
          {(describedBy) => (
            <input
              id="module-semester"
              inputMode="numeric"
              value={values.semester}
              onChange={(e) => set("semester", e.target.value)}
              aria-invalid={invalid("semester")}
              aria-describedby={describedBy}
            />
          )}
        </Field>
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
        <Field
          id="module-grade"
          label="Grade"
          error={errors.grade}
          hint={
            values.status === "passed"
              ? "1.0 (best) to 5.0, optional"
              : "Only for passed modules"
          }
        >
          {(describedBy) => (
            <input
              id="module-grade"
              inputMode="decimal"
              value={values.status === "passed" ? values.grade : ""}
              onChange={(e) => set("grade", e.target.value)}
              placeholder="e.g. 1.7"
              disabled={values.status !== "passed"}
              aria-invalid={invalid("grade")}
              aria-describedby={describedBy}
            />
          )}
        </Field>
        <Field
          id="module-exam"
          label="Exam date"
          error={errors.examDate}
          hint="Optional"
        >
          {(describedBy) => (
            <input
              id="module-exam"
              type="date"
              value={values.examDate}
              onChange={(e) => set("examDate", e.target.value)}
              aria-invalid={invalid("examDate")}
              aria-describedby={describedBy}
            />
          )}
        </Field>
      </div>

      <label
        className={`switch${values.status === "passed" ? " switch--off" : ""}`}
      >
        <input
          type="checkbox"
          id="module-registered"
          name="registered"
          className="switch__input"
          checked={values.status !== "passed" && values.registered}
          onChange={(e) => set("registered", e.target.checked)}
          disabled={values.status === "passed"}
          aria-labelledby="module-registered-label"
          aria-describedby="module-registered-hint"
        />
        <span className="switch__track" aria-hidden="true" />
        <span className="switch__text">
          <span className="switch__label" id="module-registered-label">
            Registered for the exam
          </span>
          <span className="field__hint" id="module-registered-hint">
            {values.status === "passed"
              ? "Passed: nothing left to register"
              : "Tick it once you have registered in TUconnect"}
          </span>
        </span>
      </label>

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
