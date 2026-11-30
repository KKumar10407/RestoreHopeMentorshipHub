import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";

import { db } from "../firebaseConfig";
import GoalCompleteGraph from "../components/GoalCompleteGraph";

interface Goal {
  id: string;
  title: string;
  createdAt: string;
  dueDate: string;
  completed: boolean;
}

function formatGoalDate(value: unknown): string {
  let date: Date;

  if (value instanceof Timestamp) {
    date = value.toDate();
  } else if (typeof value === "string") {
    const text = value.trim();

    if (!text || text.toUpperCase() === "NO TARGET DATE") {
      return "";
    }

    // Preserve older dates that are already formatted.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return text.toUpperCase();
    }

    // Treat a date-only value as local time.
    date = new Date(`${text}T00:00:00`);
  } else {
    return "";
  }

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Read the same collection Christa's forms save to.
    const goalsQuery = query(
      collection(db, "goals"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      goalsQuery,
      (snapshot) => {
        const savedGoals: Goal[] = snapshot.docs.map((goalDoc) => {
          const data = goalDoc.data();

          return {
            id: goalDoc.id,
            title: String(data.title ?? "UNTITLED GOAL"),
            createdAt: formatGoalDate(data.createdAt),
            dueDate: formatGoalDate(data.date),
            completed: data.completed === true,
          };
        });

        setGoals(savedGoals);
        setError("");
        setLoading(false);
      },
      (cause) => {
        console.error("Failed to load goals:", cause);
        setGoals([]);
        setError(
          "Unable to load goals. Refresh the page to try again."
        );
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const completedCount = goals.filter((goal) => goal.completed).length;

  const percent =
    goals.length > 0
      ? Math.round((completedCount / goals.length) * 100)
      : 0;

  return (
    <main
      aria-busy={loading}
      className="min-h-[calc(100dvh-5rem)] bg-[#F2DDF2] px-5 py-8 text-left text-[#39263F] [color-scheme:light] sm:px-10 lg:px-16 lg:py-10"
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-10">
          <h1 className="m-0! text-2xl! font-semibold! tracking-normal!">
            GOALS
          </h1>
        </header>

        {loading && (
          <p role="status" className="text-sm">
            Loading goals…
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
            <div className="flex justify-center">
              <GoalCompleteGraph
                percent={percent}
                trailColor="#FFFFFF"
                className="h-56 w-56 sm:h-64 sm:w-64 lg:h-72 lg:w-72"
              />
            </div>

            <section
              aria-labelledby="all-goals-heading"
              className="min-w-0"
            >
              <h2
                id="all-goals-heading"
                className="m-0! text-xl! font-semibold!"
              >
                ALL GOALS
              </h2>

              <p className="mb-4! mt-1! text-xs">
                {completedCount} OF {goals.length} COMPLETED
              </p>

              {goals.length === 0 ? (
                <p className="bg-[#FFF9FF] px-5 py-6 text-sm">
                  No goals yet.
                </p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {goals.map((goal) => (
                    <li
                      key={goal.id}
                      className="flex flex-col gap-3 bg-[#FFF9FF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <h3 className="m-0! break-words text-base! font-medium!">
                          {goal.title}
                        </h3>

                        <p className="mb-0! mt-1! text-[10px]">
                          {goal.createdAt
                            ? `CREATED ${goal.createdAt}`
                            : "CREATED DATE UNAVAILABLE"}

                          {" | "}

                          {goal.dueDate
                            ? `DUE ${goal.dueDate}`
                            : "NO DUE DATE"}
                        </p>
                      </div>

                      <span className="shrink-0 whitespace-nowrap text-xs">
                        {goal.completed
                          ? "COMPLETED"
                          : "NOT COMPLETED"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}