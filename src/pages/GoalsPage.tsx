import { Navigate } from "react-router";
import { Timestamp } from "firebase/firestore";
import GoalCompleteGraph from "../components/GoalCompleteGraph";
import { useMentorGoals } from "../GoalsHandler";
import CompletedStatus from "../components/CompletedStatus";


interface Goal {
  id: string;
  title: string;
  createdAt: string;
  dueDate: string;
  completed: boolean;
}

function formatGoalDate(value: unknown): string {
  let date: Date;

  if (typeof value === "number") {
    date = new Date(value);
  } else if (value instanceof Timestamp) {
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
  const {
    goals: sharedGoals,
    completedCount,
    percent,
    loading,
    error,
    unpaired,
    role,
    hasMentee,
    signedOut,
  } = useMentorGoals();

  const goals: Goal[] = sharedGoals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    createdAt: formatGoalDate(goal.createdAt),
    dueDate: formatGoalDate(goal.date),
    completed: goal.completed,
  }));

  if (signedOut) return <Navigate to="/login" replace />;
  const waitingForMentee = !loading && !error && role === "mentor" && !hasMentee;

  return (
    <main
      aria-busy={loading}
      className="min-h-[calc(100dvh-6rem)] bg-[#F2DDF2] px-5 py-4 text-left text-[#39263F] [color-scheme:light] sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <header>
          <h1 className="m-0! text-2xl! font-semibold! tracking-normal! sm:text-3xl!">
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

        {waitingForMentee && (
          <p role="status" className="text-sm">Mentee match coming soon...</p>
        )}

        {!loading && !error && !waitingForMentee && (
          <div className="mx-auto max-w-3xl lg:-mt-10"> {/*The negative pulls ring + list up on wide screens*/}
            <div className="flex justify-center">
              <GoalCompleteGraph
                percent={percent}
                trailColor="#FFFFFF"
                pathColor="#B8DEDA"
                percentClassName="text-3xl font-semibold"
                className="h-40 w-40 text-xs"
              />
            </div>

            <section
              aria-labelledby="all-goals-heading"
              className="mt-3 min-w-0"
            >
              <h2
                id="all-goals-heading"
                className="m-0! text-xl! font-semibold!"
              >
                ALL GOALS
              </h2>

              <p className="mb-4! mt-1! text-sm">
                {completedCount} OF {goals.length} COMPLETED
              </p>

              {goals.length === 0 ? (
                <p className="bg-[#FFF9FF] px-5 py-6 text-sm">
                  {unpaired ? "Mentor match coming soon..." : "No goals yet."}
                </p>
              ) : (
                <div className="max-h-[48vh] overflow-y-auto pl-2 [direction:rtl] [scrollbar-color:#c9a8cd_transparent] [scrollbar-width:thick]">
                  <ul className="m-0 flex list-none flex-col gap-3 p-0 [direction:ltr]">
                    {goals.map((goal) => (
                      <li
                        key={goal.id}
                        className="flex flex-col gap-3 bg-[#FFF9FF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <h3 className="m-0! break-words text-lg! font-semibold! uppercase">
                            {goal.title}
                          </h3>

                          <p className="mb-0! mt-1! text-xs">
                            {goal.createdAt
                              ? `CREATED ${goal.createdAt}`
                              : "CREATED DATE UNAVAILABLE"}

                            {" | "}

                            {goal.dueDate
                              ? `DUE ${goal.dueDate}`
                              : "NO DUE DATE"}
                          </p>
                        </div>

                        <CompletedStatus completed={goal.completed} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
