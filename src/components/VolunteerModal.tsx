import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import type { VolunteerTask } from "../VolunteerData";

interface VolunteerSignupModalProps {
  onClose: () => void;
  // Only unclaimed tasks should be passed in.
  tasks: VolunteerTask[];
  onSignUp: (taskId: string) => Promise<void> | void;
}

const inputClass =
  "w-full rounded-lg border border-[#e4cce7] bg-white px-3 py-2 text-sm text-[#3c2941] focus:outline-none focus:ring-2 focus:ring-[#73457d] disabled:opacity-60";
const labelClass = "mb-1 block text-xs font-medium uppercase text-[#3c2941]";

export function VolunteerSignupModal({ onClose, tasks, onSignUp }: VolunteerSignupModalProps) {
  const [taskId, setTaskId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedTask = tasks.find((task) => task.id === taskId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    if (!selectedTask) {
      setError("Select a task to volunteer for.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      await onSignUp(selectedTask.id);
      onClose();
    } catch (cause) {
      // The page handler throws a readable message (e.g. "someone else just signed up").
      setError(cause instanceof Error ? cause.message : "Unable to sign up. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-6 text-[#3c2941] shadow-xl">
        <div className="mb-1 flex items-start justify-between">
          <h2 className="text-lg font-semibold uppercase tracking-wide">SIGN UP TO VOLUNTEER</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex items-center gap-1 text-xs font-semibold uppercase text-[#3c2941]/70 hover:text-[#3c2941] disabled:opacity-50"
          >
            CLOSE <X size={16} />
          </button>
        </div>
        <p className="mb-5 text-xs uppercase text-[#3c2941]/75">
          CHOOSE A TASK TO VOLUNTEER FOR.
        </p>

        <form onSubmit={handleSubmit} aria-busy={saving} className="space-y-4">
          <div>
            <label htmlFor="volunteerTask" className={labelClass}>
              Task
            </label>
            <select
              id="volunteerTask"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className={inputClass}
              disabled={saving || tasks.length === 0}
              required
            >
              <option value="" disabled>
                {tasks.length === 0 ? "No open tasks right now" : "Select a task"}
              </option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>

          {/* The admin posts one time per task, so this dropdown only ever has one choice. */}
          <div>
            <label htmlFor="volunteerDateTime" className={labelClass}>
              Date/Time
            </label>
            <select
              id="volunteerDateTime"
              value={selectedTask ? "posted" : ""}
              onChange={() => {}}
              className={inputClass}
              disabled={saving || !selectedTask}
            >
              {selectedTask ? (
                <option value="posted">{selectedTask.dateTime || "No time posted"}</option>
              ) : (
                <option value="">Select date/time</option>
              )}
            </select>
          </div>

          {selectedTask?.description && (
            <p className="text-sm text-[#3c2941]/80">{selectedTask.description}</p>
          )}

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
              className="rounded-lg border border-[#e4cce7] bg-white px-5 py-2 text-xs font-semibold uppercase hover:bg-[#f1def1] disabled:opacity-60"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={saving || tasks.length === 0}
              className="rounded-lg bg-[#b8dedb] px-5 py-2 text-xs font-semibold uppercase hover:bg-[#a5cfcc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "SIGNING UP..." : "SIGN UP"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}