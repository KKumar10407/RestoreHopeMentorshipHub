import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { auth, db } from "../firebaseConfig";

interface Mentee {
  id: string;
  name: string;
  email: string;
}

interface ActionItem {
  id: string;
  menteeId: string;
  legacyMenteeName: string;
  title: string;
  description: string;
  dueDate: string;
  status: "open" | "completed";
  createdAt: number;
}

interface TaskDraft {
  menteeId: string;
  title: string;
  description: string;
  dueDate: string;
}

interface DashboardData {
  uid: string;
  items: ActionItem[];
  mentees: Mentee[];
  itemsLoading: boolean;
  menteesLoading: boolean;
  itemsError: string;
  menteesError: string;
}

const text = (value: unknown): string =>
  typeof value === "string" ? value : "";

function actionStatus(
  data: Record<string, unknown>
): ActionItem["status"] {
  if (data.status === "open" || data.status === "completed") {
    return data.status;
  }

  return data.completed === true ? "completed" : "open";
}

function dateInput(value: unknown): string {
  if (value instanceof Timestamp) {
    const date = value.toDate();

    return [
      String(date.getFullYear()).padStart(4, "0"),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  const candidate = text(value);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(candidate)) {
    return "";
  }

  const [year, month, day] = candidate.split("-").map(Number);
  const date = new Date(0);

  date.setFullYear(year, month - 1, day);

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? candidate
    : "";
}

function readActionItem(
  id: string,
  data: Record<string, unknown>
): ActionItem {
  return {
    id,
    menteeId: text(data.menteeId) || text(data.assignedMenteeId),
    legacyMenteeName: text(data.assignedMenteeName),
    title: text(data.title) || "Untitled action item",
    description: text(data.description),
    dueDate: dateInput(data.dueDate),
    status: actionStatus(data),
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toMillis()
        : 0,
  };
}

function readMentee(
  id: string,
  data: Record<string, unknown>
): Mentee {
  return {
    id,
    name:
      text(data.name).trim() ||
      `${text(data.firstName)} ${text(data.lastName)}`.trim() ||
      text(data.email) ||
      "Unnamed mentee",
    email: text(data.email),
  };
}

function validateDraft(
  draft: TaskDraft,
  mentees: Mentee[]
): TaskDraft {
  const cleaned = {
    ...draft,
    title: draft.title.trim(),
    description: draft.description.trim(),
  };

  if (!mentees.some((mentee) => mentee.id === cleaned.menteeId)) {
    throw new Error("Choose a registered mentee.");
  }

  if (!cleaned.title || cleaned.title.length > 120) {
    throw new Error("Enter a task title of up to 120 characters.");
  }

  if (cleaned.description.length > 2000) {
    throw new Error(
      "Keep instructions to 2,000 characters or fewer."
    );
  }

  if (
    cleaned.dueDate &&
    dateInput(cleaned.dueDate) !== cleaned.dueDate
  ) {
    throw new Error("Choose a valid due date.");
  }

  return cleaned;
}

interface TaskFormProps {
  task: ActionItem | null;
  mentees: Mentee[];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: TaskDraft) => Promise<void>;
}

function MenteeTaskForm({
  task,
  mentees,
  saving,
  onClose,
  onSave,
}: TaskFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [error, setError] = useState("");

  const inputClass =
    "min-h-11 w-full rounded-lg border border-[#e4cce7] bg-white px-3 py-2 text-sm text-[#3c2941] focus:outline-none focus:ring-2 focus:ring-[#73457d]";

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    dialog?.showModal();

    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || submitting.current) {
      return;
    }

    const formData = new FormData(event.currentTarget);

    submitting.current = true;
    setError("");

    try {
      const draft = validateDraft(
        {
          menteeId: String(formData.get("menteeId") ?? ""),
          title: String(formData.get("title") ?? ""),
          description: String(formData.get("description") ?? ""),
          dueDate: String(formData.get("dueDate") ?? ""),
        },
        mentees
      );

      await onSave(draft);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save this task."
      );
    } finally {
      submitting.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-form-heading"
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90svh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl bg-[#fffaff] p-5 text-left text-[#3c2941] shadow-xl backdrop:bg-[#39263F]/45 [color-scheme:light] sm:p-6"
    >
      <header className="mb-6 flex items-center justify-between gap-4">
        <h2
          id="task-form-heading"
          className="m-0! text-lg! font-semibold! tracking-normal!"
        >
          {task ? "EDIT ACTION ITEM" : "ADD NEW TASK"}
        </h2>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close task form"
          className="flex min-h-11 items-center gap-2 text-xs disabled:opacity-50"
        >
          CLOSE
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit} aria-busy={saving}>
        <fieldset
          disabled={saving}
          className="min-w-0 space-y-5"
        >
          <div>
            <label
              htmlFor="task-mentee"
              className="mb-1 block text-xs font-medium uppercase"
            >
              Assign to mentee *
            </label>

            <select
              id="task-mentee"
              name="menteeId"
              required
              defaultValue={
                task &&
                mentees.some(
                  (mentee) => mentee.id === task.menteeId
                )
                  ? task.menteeId
                  : ""
              }
              className={inputClass}
            >
              <option value="" disabled>
                Select a mentee...
              </option>

              {mentees.map((mentee) => (
                <option key={mentee.id} value={mentee.id}>
                  {mentee.name}
                  {mentee.email ? ` — ${mentee.email}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-title"
              className="mb-1 block text-xs font-medium uppercase"
            >
              Task title *
            </label>

            <input
              id="task-title"
              name="title"
              required
              maxLength={120}
              defaultValue={task?.title ?? ""}
              placeholder="e.g. PREPARE RESUME DRAFT"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="mb-1 block text-xs font-medium uppercase"
            >
              Details / instructions
            </label>

            <textarea
              id="task-description"
              name="description"
              rows={4}
              maxLength={2000}
              defaultValue={task?.description ?? ""}
              placeholder="Add specific instructions..."
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label
              htmlFor="task-due"
              className="mb-1 block text-xs font-medium uppercase"
            >
              Due date
            </label>

            <input
              id="task-due"
              name="dueDate"
              type="date"
              defaultValue={task?.dueDate ?? ""}
              className={inputClass}
            />
          </div>
        </fieldset>

        {error && (
          <p
            role="alert"
            className="mt-4! text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <footer className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-11 rounded-lg border border-[#e4cce7] bg-white px-5 py-2 text-xs font-medium disabled:opacity-50"
          >
            CANCEL
          </button>

          <button
            type="submit"
            disabled={saving || mentees.length === 0}
            className="min-h-11 rounded-lg bg-[#b8dedb] px-5 py-2 text-xs font-semibold hover:bg-[#a5cfcc] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "SAVING..."
              : task
                ? "SAVE CHANGES"
                : "CREATE TASK"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export default function AdminTasksDashboard() {
  const [data, setData] = useState<DashboardData>({
    uid: "",
    items: [],
    mentees: [],
    itemsLoading: true,
    menteesLoading: true,
    itemsError: "",
    menteesError: "",
  });

  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);

  const [editor, setEditor] = useState<{
    uid: string;
    task: ActionItem | null;
  } | null>(null);

  const [working, setWorking] = useState(false);
  const [mutationError, setMutationError] = useState("");

  const mounted = useRef(false);
  const mutationLock = useRef(false);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;

    let stopItems: (() => void) | undefined;
    let stopMentees: (() => void) | undefined;

    mounted.current = true;

    const stopAuth = onAuthStateChanged(auth, (user) => {
      if (!active) {
        return;
      }

      const requestId = ++requestNumber;

      stopItems?.();
      stopMentees?.();

      setEditor(null);
      setMutationError("");

      const uid = user?.uid ?? "";

      setData({
        uid,
        items: [],
        mentees: [],
        itemsLoading: Boolean(uid),
        menteesLoading: Boolean(uid),
        itemsError: uid
          ? ""
          : "Sign in as an administrator to view action items.",
        menteesError: "",
      });

      if (!uid || !active) {
        return;
      }

      const isCurrent = () =>
        active &&
        requestId === requestNumber &&
        auth.currentUser?.uid === uid;

      stopItems = onSnapshot(
        collection(db, "actionItems"),
        (snapshot) => {
          if (!isCurrent()) {
            return;
          }

          const items = snapshot.docs
            .map((item) =>
              readActionItem(item.id, item.data())
            )
            .sort(
              (a, b) =>
                b.createdAt - a.createdAt ||
                a.id.localeCompare(b.id)
            );

          setData((previous) => ({
            ...previous,
            items,
            itemsLoading: false,
            itemsError: "",
          }));
        },
        (cause) => {
          if (!isCurrent()) {
            return;
          }

          console.error("Loading action items failed:", cause);

          setData((previous) => ({
            ...previous,
            items: [],
            itemsLoading: false,
            itemsError:
              "Unable to load action items. Please try again.",
          }));
        }
      );

      stopMentees = onSnapshot(
        query(
          collection(db, "users"),
          where("role", "==", "mentee")
        ),
        (snapshot) => {
          if (!isCurrent()) {
            return;
          }

          const mentees = snapshot.docs
            .map((item) =>
              readMentee(item.id, item.data())
            )
            .sort(
              (a, b) =>
                a.name.localeCompare(b.name) ||
                a.id.localeCompare(b.id)
            );

          setData((previous) => ({
            ...previous,
            mentees,
            menteesLoading: false,
            menteesError: "",
          }));
        },
        (cause) => {
          if (!isCurrent()) {
            return;
          }

          console.error("Loading mentees failed:", cause);

          setData((previous) => ({
            ...previous,
            mentees: [],
            menteesLoading: false,
            menteesError:
              "Unable to load mentee profiles. Please try again.",
          }));
        }
      );
    });

    return () => {
      active = false;
      mounted.current = false;
      requestNumber++;

      stopAuth();
      stopItems?.();
      stopMentees?.();
    };
  }, [retry]);

  const currentAccount =
    Boolean(data.uid) &&
    data.uid === auth.currentUser?.uid;

  const loading =
    !currentAccount ||
    data.itemsLoading ||
    data.menteesLoading;

  const loadError = data.itemsError || data.menteesError;
  const mentees = currentAccount ? data.mentees : [];

  const names = new Map(
    mentees.map((mentee) => [mentee.id, mentee.name])
  );

  const menteeName = (item: ActionItem) =>
    names.get(item.menteeId) ||
    item.legacyMenteeName ||
    "Mentee unavailable";

  const visibleItems = currentAccount
    ? data.items.filter((item) =>
        menteeName(item)
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase())
      )
    : [];

  function closeEditor() {
    if (!mutationLock.current) {
      setEditor(null);
    }
  }

  async function handleSaveTask(draft: TaskDraft) {
    const uid = auth.currentUser?.uid;

    if (!uid || editor?.uid !== uid || data.uid !== uid) {
      throw new Error(
        "Your account changed. Reopen the task form."
      );
    }

    if (mutationLock.current) {
      throw new Error(
        "Please wait for the current change to finish."
      );
    }

    const fields = validateDraft(draft, mentees);

    mutationLock.current = true;
    setWorking(true);
    setMutationError("");

    try {
      if (editor.task) {
        const taskRef = doc(
          db,
          "actionItems",
          editor.task.id
        );

        await runTransaction(db, async (transaction) => {
          const snapshot = await transaction.get(taskRef);

          if (auth.currentUser?.uid !== uid) {
            throw new Error("Your account changed.");
          }

          if (!snapshot.exists()) {
            throw new Error(
              "This action item no longer exists."
            );
          }

          transaction.update(taskRef, {
            ...fields,
            // Preserve the latest completion status.
            status: actionStatus(snapshot.data()),
            updatedAt: serverTimestamp(),
          });
        });
      } else {
        await addDoc(collection(db, "actionItems"), {
          ...fields,
          status: "open",
          createdAt: serverTimestamp(),
        });
      }

      if (
        mounted.current &&
        auth.currentUser?.uid === uid
      ) {
        setEditor(null);
      }
    } catch (cause) {
      console.error("Saving action item failed:", cause);

      throw new Error(
        "Unable to save this action item. Please try again.",
        { cause }
      );
    } finally {
      mutationLock.current = false;

      if (mounted.current) {
        setWorking(false);
      }
    }
  }

  async function handleDeleteTask(item: ActionItem) {
    const uid = auth.currentUser?.uid;

    if (
      !uid ||
      uid !== data.uid ||
      mutationLock.current
    ) {
      return;
    }

    if (
      !window.confirm(
        `Delete "${item.title}"? This cannot be undone.`
      )
    ) {
      return;
    }

    mutationLock.current = true;
    setWorking(true);
    setMutationError("");

    try {
      await deleteDoc(doc(db, "actionItems", item.id));
    } catch (cause) {
      console.error("Deleting action item failed:", cause);

      if (
        mounted.current &&
        auth.currentUser?.uid === uid
      ) {
        setMutationError(
          "Unable to delete this action item. Please try again."
        );
      }
    } finally {
      mutationLock.current = false;

      if (mounted.current) {
        setWorking(false);
      }
    }
  }

  return (
    <main className="flex-1 bg-[#f1def1] px-5 py-8 text-left font-sans text-[#3c2941] [color-scheme:light] sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="relative w-full max-w-md">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />

          <input
            type="search"
            aria-label="Search mentee name"
            placeholder="SEARCH MENTEE NAME"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="min-h-11 w-full rounded-none border border-[#73457d]/60 bg-transparent py-2 pl-10 pr-3 text-xs placeholder:text-[#3c2941] focus:outline-none focus:ring-2 focus:ring-[#73457d]"
          />
        </div>

        <header className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="m-0! text-lg! font-semibold! tracking-normal! text-[#3c2941]!">
            MENTEE ACTION ITEMS
          </h1>

          <button
            type="button"
            disabled={
              loading ||
              Boolean(loadError) ||
              working ||
              mentees.length === 0
            }
            onClick={() =>
              setEditor({
                uid: data.uid,
                task: null,
              })
            }
            className="flex min-h-11 items-center gap-2 rounded-xl bg-[#b8dedb] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider shadow-sm hover:bg-[#a5cfcc] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus size={16} aria-hidden="true" />
            ADD TASK
          </button>
        </header>

        {(loadError || mutationError) && (
          <p
            role="alert"
            className="mb-4! text-sm text-red-700"
          >
            {loadError || mutationError}
          </p>
        )}

        {loadError && (
          <button
            type="button"
            disabled={working}
            onClick={() =>
              setRetry((previous) => previous + 1)
            }
            className="mb-4 min-h-11 text-xs underline"
          >
            TRY AGAIN
          </button>
        )}

        <div
          className="overflow-hidden rounded-lg border border-[#e4cce7] bg-[#fffaff] shadow-sm"
          aria-busy={loading}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-xs">
              <caption className="sr-only">
                Mentee action items and completion status
              </caption>

              <colgroup>
                <col className="w-[19%]" />
                <col className="w-[23%]" />
                <col className="w-[25%]" />
                <col className="w-[16%]" />
                <col className="w-[17%]" />
              </colgroup>

              <thead>
                <tr className="bg-[#ead5ee]/60 text-[11px] font-semibold uppercase">
                  <th scope="col" className="px-4 py-3">
                    MENTEE
                  </th>

                  <th scope="col" className="px-4 py-3">
                    TASK
                  </th>

                  <th scope="col" className="px-4 py-3">
                    DESCRIPTION
                  </th>

                  <th scope="col" className="px-4 py-3">
                    DUE DATE
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-center"
                  >
                    STATUS
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#e4cce7]">
                {loadError ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center"
                    >
                      Action items could not be loaded.
                    </td>
                  </tr>
                ) : loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center"
                      role="status"
                    >
                      Loading action items...
                    </td>
                  </tr>
                ) : visibleItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center"
                      role="status"
                    >
                      {search.trim()
                        ? "No action items match this mentee name."
                        : mentees.length === 0
                          ? "No mentee profiles have been registered yet."
                          : "No mentee action items have been assigned yet."}
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((item) => (
                    <tr key={item.id}>
                      <td className="break-words px-4 py-3 align-top">
                        {menteeName(item)}
                      </td>

                      <td className="px-4 py-3 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0 break-words">
                            {item.title}
                          </span>

                          <span className="flex shrink-0 items-center">
                            <button
                              type="button"
                              disabled={working}
                              aria-label={`Edit ${item.title}`}
                              onClick={() =>
                                setEditor({
                                  uid: data.uid,
                                  task: item,
                                })
                              }
                              className="rounded p-1.5 hover:bg-[#f1def1] disabled:opacity-50"
                            >
                              <Pencil
                                size={14}
                                aria-hidden="true"
                              />
                            </button>

                            <button
                              type="button"
                              disabled={working}
                              aria-label={`Delete ${item.title}`}
                              onClick={() =>
                                void handleDeleteTask(item)
                              }
                              className="rounded p-1.5 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2
                                size={14}
                                aria-hidden="true"
                              />
                            </button>
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-pre-wrap break-words px-4 py-3 align-top">
                        {item.description || "—"}
                      </td>

                      <td className="px-4 py-3 align-top">
                        {item.dueDate || "—"}
                      </td>

                      <td className="px-4 py-3 text-center align-top">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-[10px] font-medium uppercase leading-tight ${
                            item.status === "completed"
                              ? "bg-[#d5f0e3]"
                              : "bg-[#ead5ee]"
                          }`}
                        >
                          {item.status === "completed"
                            ? "COMPLETED"
                            : "IN PROGRESS"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editor &&
        currentAccount &&
        editor.uid === data.uid && (
          <MenteeTaskForm
            key={`${editor.uid}:${editor.task?.id ?? "new"}`}
            task={editor.task}
            mentees={mentees}
            saving={working}
            onClose={closeEditor}
            onSave={handleSaveTask}
          />
        )}
    </main>
  );
}