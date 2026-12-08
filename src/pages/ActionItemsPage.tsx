import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import CompletedStatus from "../components/CompletedStatus";
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

interface ActionItem {
  id: string;
  title: string;
  description: string;
  createdAt: number | null;
  dueDate: string;
  status: "open" | "completed";
}

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase();

// dueDate miight be saved as a Firestore Timestamp or as a "YYYY-MM-DD" string.
function formatDue(value: unknown): string {
  if (value instanceof Timestamp) return formatDate(value.toMillis());

  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (match) {
      return formatDate(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime());
    }
    return value.toUpperCase();
  }

  return "";
}

const ActionItemsPage = () => {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [hasMentee, setHasMentee] = useState(false);
  const [items, setItems] = useState<ActionItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setSignedOut(true);
        setLoading(false);
        return;
      }

      setUid(user.uid);

      try {
        const userSnapshot = await getDoc(doc(db, "users", user.uid));
        const menteeId: string | undefined = userSnapshot.data()?.menteeId;
        setHasMentee(Boolean(menteeId));

        if (menteeId) {
          const itemSnapshot = await getDocs(
            query(collection(db, "actionItems"), where("menteeId", "==", menteeId))
          );

          setItems(
            itemSnapshot.docs
              .map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  title: data.title ?? "",
                  description: data.description ?? "",
                  createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : null,
                  dueDate: formatDue(data.dueDate),
                  status: data.status === "completed" ? "completed" : "open",
                } as ActionItem;
              })
              // Newest first.
              .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
          );
        }
      } catch (cause) {
        console.error("Loading action items failed:", cause);
        setError("Unable to load action items. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  async function handleUpdateStatus(itemId: string) {
    if (!uid || busyId) return;

    setError("");
    setBusyId(itemId);

    try {
      await updateDoc(doc(db, "actionItems", itemId), {
        status: "completed",
        completedAt: serverTimestamp(),
        completedBy: uid,
      });

      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, status: "completed" } : i)));
    } catch (cause) {
      console.error("Updating action item failed:", cause);
      setError("Unable to update that action item. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (signedOut) {
    return <Navigate to="/login" replace />;
  }

  const completedCount = items.filter((item) => item.status === "completed").length;
  const emptyState = "bg-[#FFF9FF] px-5 py-4 text-sm text-[#39263F]/70";

  if (!loading && !error && !hasMentee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2DDF2] px-6">
        <h1 className="text-center text-3xl font-semibold uppercase text-[#39263F]">
          Mentee match coming soon...
        </h1>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2DDF2]">
      <div className="px-6 py-10 md:px-16">
        <h1 className="text-3xl font-bold text-[#39263F]">ACTION ITEMS</h1>
        <p className="mb-8 mt-2 text-sm text-[#39263F]">
          {completedCount} OF {items.length} COMPLETED
        </p>

        {error && (
          <p role="alert" className="mb-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3">
          {loading ? (
            <p role="status" className="text-sm text-[#39263F]">Loading action items…</p>
          ) : !hasMentee ? (
            <div className={emptyState}>Mentee match coming soon...</div>
          ) : items.length === 0 ? (
            <div className={emptyState}>No action items have been assigned yet.</div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 bg-[#FFF9FF] px-5 py-4 text-[#39263F] md:flex-row md:items-center md:justify-between md:gap-6"
              >
                <div className="md:w-1/3">
                  <p className="text-lg">{item.title}</p>
                  <p className="text-sm">
                    {item.createdAt !== null && `CREATED ${formatDate(item.createdAt)}`}
                    {item.createdAt !== null && item.dueDate && " | "}
                    {item.dueDate && `DUE ${item.dueDate}`}
                  </p>
                </div>

                <p className="text-sm md:w-1/6">
                  <CompletedStatus completed={item.status === "completed"} />
                </p>

                <p className="text-sm md:flex-1">{item.description}</p>

                <button
                  className="rounded-lg bg-[#b8dedb] px-5 py-2 text-xs font-semibold uppercase hover:bg-[#a5cfcc] disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={() => handleUpdateStatus(item.id)}
                  disabled={item.status === "completed" || busyId !== null}
                >
                  {busyId === item.id ? "UPDATING..." : "UPDATE STATUS"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ActionItemsPage;
