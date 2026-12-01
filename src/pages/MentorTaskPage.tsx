import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

// Posted by the admin. claimedBy is null until a mentor signs up.
interface VolunteerTask {
  id: string;
  title: string;
  description: string;
  claimedBy: string | null;
}

// Assigned to a mentee by the admin. The paired mentor can mark it completed.
interface ActionItem {
  id: string;
  title: string;
  status: "open" | "completed";
}

const buttonClass =
  "rounded-xl bg-[#B8DEDA] px-6 py-2 text-[#39263F] disabled:opacity-60";

const cardClass =
  "flex items-center justify-between gap-6 rounded-3xl bg-[#FFF9FF] px-8 py-5 shadow-sm";

const MentorTaskPage = () => {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMentor, setIsMentor] = useState(false);
  const [hasMentee, setHasMentee] = useState(false);
  const [tasks, setTasks] = useState<VolunteerTask[]>([]);
  const [items, setItems] = useState<ActionItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUid(null);
        setLoading(false);
        return;
      }

      setUid(user.uid);

      try {
        const userSnapshot = await getDoc(doc(db, "users", user.uid));
        const userData = userSnapshot.data();
        const menteeId: string | undefined = userData?.menteeId;

        setIsMentor(userData?.role === "mentor");
        setHasMentee(Boolean(menteeId));

        try {
          const taskSnapshot = await getDocs(collection(db, "volunteerTasks"));
          setTasks(
            taskSnapshot.docs.map((d) => ({
              id: d.id,
              title: d.data().title ?? "",
              description: d.data().description ?? "",
              claimedBy: d.data().claimedBy ?? null,
            }))
          );
        }
        catch (cause) {
          console.error("Loading volunteer tasks failed:", cause);
          setError("Unable to load volunteer tasks. Please refresh and try again.");
        }

        if (menteeId) {
          try {
            const itemSnapshot = await getDocs(
              query(collection(db, "actionItems"), where("menteeId", "==", menteeId))
            );
            setItems(
              itemSnapshot.docs.map((d) => ({
                id: d.id,
                title: d.data().title ?? "",
                status: d.data().status === "completed" ? "completed" : "open",
              }))
            );
          } catch (cause) {
            console.error("Loading action items failed:", cause);
            setError("Unable to load action items. Please refresh and try again.");
          }
        }
      } catch (cause) {
        console.error("Loading tasks page failed:", cause);
        setError("Unable to load your tasks. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const labelFor = (task: VolunteerTask) => {
    if (task.claimedBy === null) {
      return "Open";
    }

    return task.claimedBy === uid ? "You're signed up!" : "Taken";
  };

  async function handleSignUp(taskId: string) {
    if (!uid || busyId) {
      return;
    }

    setError("");
    setBusyId(taskId);

    const taskRef = doc(db, "volunteerTasks", taskId);

    try {
      // The transaction re-reads the task, so two mentors can't both claim it.
      const claimedBy = await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(taskRef);
        const current: string | null = snapshot.data()?.claimedBy ?? null;

        if (current === null) {
          transaction.update(taskRef, { claimedBy: uid, claimedAt: serverTimestamp() });
          return uid;
        }

        return current;
      });

      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, claimedBy } : t)));

      if (claimedBy !== uid) {
        setError("Someone else just signed up for that task.");
      }
    } catch (cause) {
      console.error("Signing up failed:", cause);
      setError("Unable to sign up for that task. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleComplete(itemId: string) {
    if (!uid || busyId) {
      return;
    }

    setError("");
    setBusyId(itemId);

    try {
      await updateDoc(doc(db, "actionItems", itemId), {
        status: "completed",
        completedAt: serverTimestamp(),
        completedBy: uid,
      });

      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, status: "completed" } : i))
      );
    } catch (cause) {
      console.error("Marking complete failed:", cause);
      setError("Unable to mark that action item complete. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <p role="status" className="p-6">
        Loading tasks…
      </p>
    );
  }

  if (!uid) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F2DDF2] px-6 pb-10 text-[#39263F] md:px-48">
      <h1 className="my-10 text-4xl font-bold">TASKS</h1>

      {error && (
        <p role="alert" className="mb-6 text-sm text-red-700">
          {error}
        </p>
      )}

      {!isMentor ? (
        <p>This page is for mentors.</p>
      ) : (
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="mb-4 text-2xl font-bold">VOLUNTEER TASKS</h2>
            <div className="flex flex-col gap-4">
              {tasks.length === 0 && <p>No volunteer tasks posted yet.</p>}

              {tasks.map((task) => (
                <div key={task.id} className={cardClass}>
                  <div>
                    <p className="text-xl">{task.title}</p>
                    <p className="text-sm">{task.description}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-sm uppercase">{labelFor(task)}</span>
                    {task.claimedBy === null && (
                      <button
                        className={buttonClass}
                        onClick={() => handleSignUp(task.id)}
                        disabled={busyId !== null}
                      >
                        SIGN UP
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-bold">MENTEE ACTION ITEMS</h2>
            <div className="flex flex-col gap-4">
              {!hasMentee && <p>Mentee match coming soon...</p>}

              {hasMentee && items.length === 0 && <p>No action items assigned yet.</p>}

              {items.map((item) => (
                <div key={item.id} className={cardClass}>
                  <p className="text-xl">{item.title}</p>

                  <div className="flex items-center gap-4">
                    <span className="text-sm uppercase">
                      {item.status === "completed" ? "Completed" : "Not completed"}
                    </span>
                    {item.status === "open" && (
                      <button
                        className={buttonClass}
                        onClick={() => handleComplete(item.id)}
                        disabled={busyId !== null}
                      >
                        MARK COMPLETE
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default MentorTaskPage;
