import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { db } from "../firebaseConfig";
import { TaskFormModal } from "./TaskFormModal";
import type { Task } from "./tasks";

interface UserOption {
  id: string;
  name: string;
  role: string;
}

export default function AdminTasksDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mentees, setMentees] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingTask, setEditingTask] = useState<Task | null | undefined>(null);

  useEffect(() => {
    let loadedVolunteers: Task[] = [];
    let loadedMentees: Task[] = [];

    const updateCombinedTasks = () => {
      setTasks([...loadedVolunteers, ...loadedMentees]);
      setLoading(false);
    };

    const unsubVolunteer = onSnapshot(
      query(collection(db, "volunteerTasks"), orderBy("createdAt", "desc")),
      (snapshot) => {
        loadedVolunteers = snapshot.docs.map((item) => ({
          id: item.id,
          type: "volunteer" as const,
          ...(item.data() as Omit<Task, "id" | "type">),
        }));
        updateCombinedTasks();
      },
      (err) => {
        console.error("Error loading volunteer tasks:", err);
        setError("Unable to load volunteer tasks from Firebase.");
        setLoading(false);
      }
    );

    const unsubMentee = onSnapshot(
      query(collection(db, "actionItems"), orderBy("createdAt", "desc")),
      (snapshot) => {
        loadedMentees = snapshot.docs.map((item) => ({
          id: item.id,
          type: "mentee" as const,
          ...(item.data() as Omit<Task, "id" | "type">),
        }));
        updateCombinedTasks();
      },
      (err) => {
        console.error("Error loading mentee action items:", err);
        setError("Unable to load mentee tasks from Firebase.");
        setLoading(false);
      }
    );

    return () => {
      unsubVolunteer();
      unsubMentee();
    };
  }, []);

  useEffect(() => {
    const menteesQuery = query(
      collection(db, "users"),
      where("role", "==", "mentee")
    );

    const unsubscribe = onSnapshot(menteesQuery, (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: `${d.firstName ?? ""} ${d.lastName ?? ""}`.trim() || d.email,
          role: "mentee",
        };
      });
      setMentees(list);
    });

    return unsubscribe;
  }, []);

  async function handleSaveTask(taskData: Omit<Task, "id">, taskId?: string) {
    setError("");
    
    const targetCollection =
      taskData.type === "volunteer" ? "volunteerTasks" : "actionItems";

    try {
      if (taskId) {
        await updateDoc(doc(db, targetCollection, taskId), {
          ...taskData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, targetCollection), {
          ...taskData,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error("Failed to save task:", err);
      setError("Unable to save task. Please try again.");
    }
  }

  
  async function handleDeleteTask(taskId: string, type: "volunteer" | "mentee") {
    setError("");
    const targetCollection =
      type === "volunteer" ? "volunteerTasks" : "actionItems";
    try {
      await deleteDoc(doc(db, targetCollection, taskId));
    } catch (err) {
      console.error("Failed to delete task:", err);
      setError("Unable to remove task.");
    }
  }

  const volunteerTasks = tasks.filter((t) => t.type === "volunteer");
  const menteeTasks = tasks.filter((t) => t.type === "mentee");

  return (
    <main className="min-h-screen bg-[#f1def1] p-5 text-left text-[#3c2941] [color-scheme:light] sm:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="m-0! text-2xl! font-semibold! tracking-normal! text-[#3c2941]!">
              ADMIN TASK MANAGEMENT
            </h1>
            <p className="mt-1 text-xs font-medium uppercase text-[#3c2941]/75">
              Review and manage program tasks and assignments.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditingTask(undefined)}
            className="flex items-center gap-2 rounded-xl bg-[#b8dedb] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#3c2941] shadow-sm transition-colors hover:bg-[#a5cfcc]"
          >
            <Plus size={16} /> ADD TASK
          </button>
        </header>

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p role="status" className="text-sm text-[#3c2941]/80">
            Loading tasks...
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
    
            <section className="space-y-4">
              <h2 className="text-base font-semibold uppercase text-[#3c2941]">
                VOLUNTEER TASKS ({volunteerTasks.length})
              </h2>

              {volunteerTasks.length === 0 ? (
                <div className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-6 text-center text-sm text-[#3c2941]/70 shadow-sm">
                  No volunteer tasks created yet.
                </div>
              ) : (
                volunteerTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-5 shadow-sm transition-colors hover:border-[#73457d]/40"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-base font-semibold tracking-wide text-[#3c2941]">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="mt-1 text-xs text-[#3c2941]/80">
                            {task.description}
                          </p>
                        )}
                        <p className="mt-2 text-[11px] font-medium uppercase text-[#3c2941]/60">
                          DUE: {task.dueDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTask(task)}
                          aria-label={`Edit ${task.title}`}
                          className="rounded-lg p-1.5 text-[#3c2941]/70 hover:bg-[#f1def1] hover:text-[#3c2941]"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id, "volunteer")}
                          aria-label={`Delete ${task.title}`}
                          className="rounded-lg p-1.5 text-[#3c2941]/70 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[#e4cce7] pt-3 text-xs">
                      {task.claimedByName ? (
                        <span className="inline-block rounded-full bg-[#b8dedb] px-3 py-1 font-semibold uppercase text-[#3c2941]">
                          CLAIMED BY: {task.claimedByName} ({task.claimedByRole})
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-[#f1def1] px-3 py-1 font-semibold uppercase text-[#3c2941]/75">
                          UNCLAIMED — OPEN TO VOLUNTEERS
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </section>

      
            <section className="space-y-4">
              <h2 className="text-base font-semibold uppercase text-[#3c2941]">
                MENTEE TASKS ({menteeTasks.length})
              </h2>

              {menteeTasks.length === 0 ? (
                <div className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-6 text-center text-sm text-[#3c2941]/70 shadow-sm">
                  No mentee tasks assigned yet.
                </div>
              ) : (
                menteeTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-5 shadow-sm transition-colors hover:border-[#73457d]/40"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-base font-semibold tracking-wide text-[#3c2941]">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="mt-1 text-xs text-[#3c2941]/80">
                            {task.description}
                          </p>
                        )}
                        <p className="mt-2 text-[11px] font-medium uppercase text-[#3c2941]/60">
                          DUE: {task.dueDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTask(task)}
                          aria-label={`Edit ${task.title}`}
                          className="rounded-lg p-1.5 text-[#3c2941]/70 hover:bg-[#f1def1] hover:text-[#3c2941]"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id, "mentee")}
                          aria-label={`Delete ${task.title}`}
                          className="rounded-lg p-1.5 text-[#3c2941]/70 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4cce7] pt-3 text-xs">
                      <span className="font-semibold uppercase text-[#73457d]">
                        ASSIGNED TO: {task.assignedMenteeName}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 font-semibold uppercase tracking-wider ${
                          task.completed
                            ? "bg-[#b8dedb] text-[#3c2941]"
                            : "bg-[#f1def1] text-[#3c2941]/75"
                        }`}
                      >
                        {task.completed ? "COMPLETED" : "IN PROGRESS"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}
      </div>

      {editingTask !== null && (
        <TaskFormModal
          onClose={() => setEditingTask(null)}
          onSave={handleSaveTask}
          existingTask={editingTask}
          mentees={mentees}
        />
      )}
    </main>
  );
}