import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  Timestamp,
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

interface ActionItem {
  id: string;
  title: string;
  description: string;
  createdAt: number | null;
  dueDate: string;
  completed: boolean;
}

interface ItemsState {
  uid: string;
  status: "loading" | "ready" | "error" | "signed-out";
  items: ActionItem[];
}

function formatDate(milliseconds: number): string {
  return new Date(milliseconds)
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
}

function formatDueDate(value: unknown): string {
  if (value instanceof Timestamp) {
    return formatDate(value.toMillis());
  }

  if (typeof value !== "string") {
    return "";
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (match) {
    return formatDate(
      new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
      ).getTime()
    );
  }

  return value.toUpperCase();
}

export default function MenteeActionItemsPage() {
  const [state, setState] = useState<ItemsState>({
    uid: "",
    status: "loading",
    items: [],
  });

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;
    let stopItems: (() => void) | undefined;

    const stopAuth = onAuthStateChanged(auth, (user) => {
      if (!active) return;

      const requestId = ++requestNumber;

      stopItems?.();
      stopItems = undefined;

      if (!user) {
        setState({
          uid: "",
          status: "signed-out",
          items: [],
        });
        return;
      }

      const uid = user.uid;

      setState({
        uid,
        status: "loading",
        items: [],
      });

      const isCurrent = () =>
        active &&
        requestId === requestNumber &&
        auth.currentUser?.uid === uid;

      stopItems = onSnapshot(
        query(
          collection(db, "actionItems"),
          where("menteeId", "==", uid)
        ),
        (snapshot) => {
          if (!isCurrent()) return;

          const items = snapshot.docs.map(
            (document): ActionItem => {
              const data = document.data();

              return {
                id: document.id,
                title:
                  typeof data.title === "string"
                    ? data.title
                    : "Untitled action item",
                description:
                  typeof data.description === "string"
                    ? data.description
                    : "",
                createdAt:
                  data.createdAt instanceof Timestamp
                    ? data.createdAt.toMillis()
                    : null,
                dueDate: formatDueDate(data.dueDate),
                completed: data.status === "completed",
              };
            }
          );

          items.sort(
            (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
          );

          setState({
            uid,
            status: "ready",
            items,
          });
        },
        (cause) => {
          if (!isCurrent()) return;

          console.error(
            "Loading mentee action items failed:",
            cause
          );

          setState({
            uid,
            status: "error",
            items: [],
          });
        }
      );
    });

    return () => {
      active = false;
      requestNumber++;
      stopItems?.();
      stopAuth();
    };
  }, [retry]);

  if (state.status === "signed-out" && !auth.currentUser) {
    return <Navigate to="/login" replace />;
  }

  const currentAccount =
    state.uid === auth.currentUser?.uid;

  const loading =
    !currentAccount || state.status === "loading";

  const items =
    currentAccount && state.status === "ready"
      ? state.items
      : [];

  const completedCount = items.filter(
    (item) => item.completed
  ).length;

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#F2DDF2] px-4 py-6 text-left text-[#39263F] sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="m-0! text-2xl! font-semibold! tracking-normal! text-[#39263F] sm:text-3xl!">
          ACTION ITEMS
        </h1>

        <p className="mt-6! text-sm uppercase">
          {completedCount} OF {items.length} COMPLETED
        </p>

        <p className="mt-2! mb-6! text-xs text-[#39263F]/75">
          Your mentor updates these statuses.
        </p>

        {loading ? (
          <p role="status" className="text-sm">
            Loading action items...
          </p>
        ) : state.status === "error" ? (
          <div>
            <p role="alert" className="text-sm text-red-700">
              Unable to load your action items. Please try again.
            </p>

            <button
              type="button"
              onClick={() => {
                setState({
                  uid: state.uid,
                  status: "loading",
                  items: [],
                });
                setRetry((previous) => previous + 1);
              }}
              className="mt-3 min-h-11 rounded-lg bg-[#B8DEDA] px-5 py-2 text-sm font-semibold"
            >
              TRY AGAIN
            </button>
          </div>
        ) : items.length === 0 ? (
          <p
            role="status"
            className="bg-[#FFF9FF] px-5 py-4 text-sm"
          >
            No action items have been assigned yet.
          </p>
        ) : (
          <ul
            aria-label="Your action items"
            className="m-0! list-none space-y-3 p-0!"
          >
            {items.map((item) => (
              <li
                key={item.id}
                className="grid min-w-0 gap-3 bg-[#FFF9FF] px-5 py-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.7fr)_minmax(0,1fr)] md:items-center md:gap-6"
              >
                <div className="min-w-0">
                  <h2 className="m-0! break-words text-base! font-medium! uppercase text-[#39263F] sm:text-lg!">
                    {item.title}
                  </h2>

                  <p className="mt-1! text-[10px] uppercase sm:text-xs">
                    {item.createdAt !== null &&
                      `CREATED ${formatDate(item.createdAt)}`}
                    {item.createdAt !== null &&
                      item.dueDate &&
                      " | "}
                    {item.dueDate && `DUE ${item.dueDate}`}
                  </p>
                </div>

                <p className="m-0! text-xs uppercase sm:text-sm">
                  {item.completed
                    ? "COMPLETED"
                    : "NOT COMPLETED"}
                </p>

                <p className="m-0! min-w-0 whitespace-pre-wrap break-words text-sm">
                  {item.description}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}