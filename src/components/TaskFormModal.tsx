import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import type { Task } from "./tasks";

interface UserOption {
  id: string;
  name: string;
  role: string;
}

interface TaskFormModalProps {
  onClose: () => void;
  onSave: (taskData: Omit<Task, "id">, taskId?: string) => Promise<void>;
  existingTask?: Task | null;
  mentees: UserOption[];
}

export function TaskFormModal({
  onClose,
  onSave,
  existingTask,
  mentees,
}: TaskFormModalProps) {
  const [taskType, setTaskType] = useState<"volunteer" | "mentee">(
    existingTask?.type ?? "volunteer"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-lg border border-[#e4cce7] bg-white px-3 py-2 text-sm text-[#3c2941] focus:outline-none focus:ring-2 focus:ring-[#73457d]";
  const labelClass = "mb-1 block text-xs font-medium uppercase text-[#3c2941]";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const dueDate = String(formData.get("dueDate") ?? "").trim();
    const assignedMenteeId = String(formData.get("assignedMenteeId") ?? "");

    if (!title) {
      setError("Task title is required.");
      return;
    }

    if (taskType === "mentee" && !assignedMenteeId) {
      setError("Please select a mentee for this task.");
      return;
    }

    const selectedMentee = mentees.find((m) => m.id === assignedMenteeId);

    setError("");
    setSaving(true);

    try {
      const payload: Omit<Task, "id"> = {
        title: title.toUpperCase(),
        description,
        dueDate: dueDate || "NO DUE DATE",
        type: taskType,
        completed: existingTask?.completed ?? false,
        ...(taskType === "mentee"
          ? {
              assignedMenteeId,
              assignedMenteeName: selectedMentee?.name ?? "Unknown Mentee",
            }
          : {
              // Preserve claim info if editing an existing claimed volunteer task
              claimedById: existingTask?.claimedById ?? "",
              claimedByName: existingTask?.claimedByName ?? "",
              claimedByRole: existingTask?.claimedByRole,
            }),
      };

      await onSave(payload, existingTask?.id);
      onClose();
    } catch {
      setError("Unable to save task. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-6 text-[#3c2941] shadow-xl">
        <div className="mb-1 flex items-start justify-between">
          <h2 className="text-lg font-semibold uppercase tracking-wide">
            {existingTask ? "EDIT TASK" : "ADD NEW TASK"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex items-center gap-1 text-xs font-semibold uppercase text-[#3c2941]/70 hover:text-[#3c2941]"
          >
            CLOSE <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} aria-busy={saving} className="mt-4 space-y-4">
          {/* Task Type Selector */}
          <div>
            <label htmlFor="taskType" className={labelClass}>
              Task Category
            </label>
            <select
              id="taskType"
              value={taskType}
              onChange={(e) =>
                setTaskType(e.target.value as "volunteer" | "mentee")
              }
              className={inputClass}
              disabled={saving}
            >
              <option value="volunteer">Volunteer Task (Open to Claim)</option>
              <option value="mentee">Mentee Task (Assigned)</option>
            </select>
          </div>

          {/* Conditional Mentee Selection */}
          {taskType === "mentee" && (
            <div>
              <label htmlFor="assignedMenteeId" className={labelClass}>
                Assign to Mentee *
              </label>
              <select
                id="assignedMenteeId"
                name="assignedMenteeId"
                defaultValue={existingTask?.assignedMenteeId ?? ""}
                className={inputClass}
                disabled={saving}
                required
              >
                <option value="" disabled>
                  Select a mentee...
                </option>
                {mentees.map((mentee) => (
                  <option key={mentee.id} value={mentee.id}>
                    {mentee.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="taskTitle" className={labelClass}>
              Task Title *
            </label>
            <input
              id="taskTitle"
              name="title"
              type="text"
              defaultValue={existingTask?.title ?? ""}
              placeholder="e.g., PREPARE RESUME DRAFT"
              className={inputClass}
              disabled={saving}
              required
            />
          </div>

          <div>
            <label htmlFor="taskDescription" className={labelClass}>
              Details / Instructions
            </label>
            <textarea
              id="taskDescription"
              name="description"
              rows={3}
              defaultValue={existingTask?.description ?? ""}
              placeholder="Add specific instructions..."
              className={`${inputClass} resize-none`}
              disabled={saving}
            />
          </div>

          <div>
            <label htmlFor="taskDueDate" className={labelClass}>
              Due Date
            </label>
            <input
              id="taskDueDate"
              name="dueDate"
              type="date"
              defaultValue={
                existingTask?.dueDate !== "NO DUE DATE"
                  ? existingTask?.dueDate
                  : ""
              }
              className={inputClass}
              disabled={saving}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#e4cce7] bg-white px-5 py-2 text-xs font-semibold uppercase hover:bg-[#f1def1]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#b8dedb] px-5 py-2 text-xs font-semibold uppercase hover:bg-[#a5cfcc] disabled:opacity-60"
            >
              {saving ? "SAVING..." : existingTask ? "SAVE CHANGES" : "CREATE TASK"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}