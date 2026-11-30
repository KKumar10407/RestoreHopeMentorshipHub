//import NavBar from "../components/NavBar";
import GoalCompleteGraph from "../components/GoalCompleteGraph";
import { useMentorGoals } from "../GoalsHandler";
import { Navigate } from "react-router";
// interface Goal {
//   id: number;
//   title: string;
//   createdAt: string;
//   completed: boolean;
// }

// // Placeholder data. Later this can come from Firebase.
// const goals: Goal[] = [
//   { id: 1, title: "GOAL 1", createdAt: "NOV 18, 2026", completed: true },
//   { id: 2, title: "GOAL 2", createdAt: "NOV 16, 2026", completed: false },
//   { id: 3, title: "GOAL 3", createdAt: "NOV 14, 2026", completed: false },
//   { id: 4, title: "GOAL 4", createdAt: "NOV 12, 2026", completed: false },
// ];

function formatMillisecs(ms: number) {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase();
}

function formatSavedDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match){
    return value;
  }
    return formatMillisecs(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime());
}


const GoalsPage = () => {
  // const completedCount = goals.filter((g) => g.completed).length;
  // const percent = Math.round((completedCount / goals.length) * 100);

  const { goals, completedCount, percent, error, loading, signedOut, hasMentee } = useMentorGoals();

  if (signedOut){
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2DDF2] flex items-center justify-center">
        <p>Loading goals...</p>
      </div>
    );
  }

  if (!hasMentee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2DDF2] px-6">
        <h1 className="text-center text-3xl font-semibold uppercase text-[#39263F]">
          Mentee match coming soon...
        </h1>
      </div>
    );
  }

  //In case if no goals have been made yet
  const emptyState = "bg-[#FFF9FF] px-5 py-4 text-sm text-[#39263F]/70";

  return (
    <div className="min-h-screen bg-[#F2DDF2]">

      <div className="px-16 py-10">
        <h1 className="mb-12 text-3xl font-bold text-[#39263F]">GOALS</h1>

        <div className="flex flex-col gap-10 md:flex-row md:items-center">
          <div className="flex justify-center md:w-1/2">
            <GoalCompleteGraph percent={percent} trailColor="#FFFFFF" className="h-72 w-72" />
          </div>

          {/* List of goals */}
          <div className="md:w-1/2">
            <h2 className="text-2xl font-bold text-[#39263F]">ALL GOALS</h2>
            <p className="mb-4 text-sm text-[#39263F]">
              {completedCount} OF {goals.length} COMPLETED
            </p>

            {/*Base case! In case if goals fail to load*/}
            {error && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="max-h-[55vh] overflow-y-auto pl-2 [direction:rtl] [scrollbar-color:#c9a8cd_transparent] [scrollbar-width:thick]">
              <div className="flex flex-col gap-3 [direction:ltr]">
                {loading ? (
                  <p role="status" className="text-sm text-[#39263F]">Loading goals…</p>
                ) : goals.length === 0 ? (
                  <div className={emptyState}>No goals yet. Add one from your dashboard!</div>
                ) : (
                goals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-center justify-between bg-[#FFF9FF] px-5 py-4 text-[#39263F]"
                  >
                    <div>
                      <p className="text-lg">{goal.title}</p>
                      <p className="text-sm">CREATED {formatMillisecs(goal.createdAt)}</p>
                      {goal.date && <p className="text-sm">TARGET: {formatSavedDate(goal.date)}</p>}
                    </div>
                    <p className="text-sm">
                      {goal.completed ? "COMPLETED" : "NOT COMPLETED"}
                    </p>
                  
                  </div>
                )))}
              </div>  
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GoalsPage;