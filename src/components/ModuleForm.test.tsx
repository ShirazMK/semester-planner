import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { toFormValues } from "../lib/formValues";
import { ModuleForm } from "./ModuleForm";

function setup(props: Partial<Parameters<typeof ModuleForm>[0]> = {}) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();
  render(
    <ModuleForm
      submitLabel="Add module"
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onSubmit, onCancel, user: userEvent.setup() };
}

const submit = () => screen.getByRole("button", { name: "Add module" });

describe("ModuleForm", () => {
  it("adds a valid module", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("Module name"), "Linear Algebra");
    await user.type(screen.getByLabelText("ECTS"), "7,5");
    await user.clear(screen.getByLabelText("Semester"));
    await user.type(screen.getByLabelText("Semester"), "2");
    await user.click(screen.getByRole("radio", { name: "Passed" }));
    await user.type(screen.getByLabelText("Grade"), "1.7");
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Linear Algebra",
      ects: 7.5,
      semester: 2,
      status: "passed",
      grade: 1.7,
    });
  });

  it("shows an error next to each invalid field and does not submit", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("ECTS"), "0");
    await user.clear(screen.getByLabelText("Semester"));
    await user.type(screen.getByLabelText("Semester"), "14");
    await user.click(submit());

    expect(onSubmit).not.toHaveBeenCalled();
    const name = screen.getByLabelText("Module name");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/Give the module a name/);
    expect(screen.getByLabelText("ECTS")).toHaveAccessibleDescription(
      /more than 0/,
    );
    expect(screen.getByLabelText("Semester")).toHaveAccessibleDescription(
      /from 1 to 12/,
    );
  });

  it("moves focus to the first invalid field", async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText("Module name"), "Statistics");
    await user.click(submit());
    await vi.waitFor(() => expect(screen.getByLabelText("ECTS")).toHaveFocus());
  });

  it("clears an error as soon as it is fixed", async () => {
    const { user } = setup();
    await user.click(submit());
    expect(screen.getByText("Give the module a name.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Module name"), "S");
    expect(
      screen.queryByText("Give the module a name."),
    ).not.toBeInTheDocument();
  });

  it("checks the grade range for passed modules", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("Module name"), "Physics");
    await user.type(screen.getByLabelText("ECTS"), "5");
    await user.click(screen.getByRole("radio", { name: "Passed" }));
    await user.type(screen.getByLabelText("Grade"), "6");
    await user.click(submit());
    expect(screen.getByLabelText("Grade")).toHaveAccessibleDescription(
      /between 1.0 and 5.0/,
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("only allows a grade for passed modules", async () => {
    const { user } = setup();
    expect(screen.getByLabelText("Grade")).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Passed" }));
    expect(screen.getByLabelText("Grade")).toBeEnabled();
  });

  it("starts filled in when editing", () => {
    setup({
      initial: toFormValues({
        name: "Databases",
        ects: 6,
        semester: 3,
        status: "in-progress",
      }),
    });
    expect(screen.getByLabelText("Module name")).toHaveValue("Databases");
    expect(screen.getByRole("radio", { name: "In progress" })).toBeChecked();
  });

  it("can be cancelled", async () => {
    const { onCancel, user } = setup();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("ModuleForm registration switch", () => {
  it("saves the registration for a module in progress", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("Module name"), "Databases");
    await user.type(screen.getByLabelText("ECTS"), "6");
    await user.click(screen.getByRole("radio", { name: "In progress" }));
    await user.click(
      screen.getByRole("checkbox", { name: "Registered for the exam" }),
    );
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ status: "in-progress", registered: true }),
    );
  });

  it("is switched off for passed modules", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("radio", { name: "Passed" }));
    expect(
      screen.getByRole("checkbox", { name: "Registered for the exam" }),
    ).toBeDisabled();
  });
});
