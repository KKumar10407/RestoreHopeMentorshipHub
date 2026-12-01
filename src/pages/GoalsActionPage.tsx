import { useState } from "react";
import { useNavigate } from "react-router";
import { auth } from "../firebaseConfig";
import ActionCard from "../components/ActionCard";
import GoalCompleteCard from "../components/GoalCompleteCard";
import { useMentorGoals } from "../GoalsHandler";
import { addGoal, logMeeting, setGoalCompleted } from "../GoalsData";
import {
  AddGoalModal,
  LogMeetingModal,
  UpdateGoalModal,
} from "../components/GoalModals";

interface Action {
  id: string;
  label: string;
}

const posActions: Action[] = [
  { id: "meeting", label: "LOG MEETING" },
  { id: "add", label: "ADD GOAL" },
  { id: "update", label: "UPDATE GOAL" },
  { id: "actionItems", label: "VIEW MENTEE ACTION ITEMS" },
];

interface GoalsActionPageProps {
  percent?: number;
  actions?: Action[];
}

const GoalsActionPage = ({
  percent = 0,
  actions = posActions,
}: GoalsActionPageProps) => {
  const navigate = useNavigate();
  const [openCard, setOpenCard] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const {
    uid,
    role,
    mentorId,
    goals,
    percent: goalPercent,
    error,
    loading,
    unpaired,
  } = useMentorGoals();

  const visibleActions = actions.filter(
    (action) =>
      action.id !== "volunteer" &&
      (role === "mentor" || action.id !== "actionItems")
  );

  const shownPercent = goals.length > 0 ? goalPercent : percent;
  const closeCard = () => setOpenCard(null);

  function requireUid() {
    if (!mentorId) {
      throw new Error("Your mentor match has not been assigned yet.");
    }
    return mentorId;
  }

  async function handleLogMeeting(
    date: string,
    duration: string,
    notes: string
  ) {
    await logMeeting(requireUid(), date, duration, notes);
    setNotice("Meeting saved.");
  }

  async function handleAddGoal(title: string, targetDate: string) {
    await addGoal(requireUid(), title, targetDate);
    setNotice("Goal added.");
  }

  async function handleUpdateGoal(goalId: string, completed: boolean) {
    await setGoalCompleted(goalId, completed);
    setNotice("Goal updated.");
  }

  function handleAction(actionId: string) {
    if (actionId === "actionItems") {
      if (role !== "mentor" || !uid || auth.currentUser?.uid !== uid) {
        setNotice("Sign in as a mentor to use this action.");
        return;
      }

      setNotice("");
      void navigate("/actions");
      return;
    }

    if (loading) {
      setNotice("Loading your goals. Please try again shortly.");
      return;
    }

    if (unpaired || !mentorId) {
      setNotice("Your mentor match has not been assigned yet.");
      return;
    }

    if (error) {
      setNotice(error);
      return;
    }

    setNotice("");
    setOpenCard(actionId);
  }

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#F2DDF2] px-4 py-6 text-left text-[#39263F] sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="m-0! mb-6! text-2xl! font-semibold! tracking-normal! text-[#39263F] sm:text-3xl!">
          GOALS
        </h1>

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {unpaired && (
          <p role="status" className="mb-4 text-sm">
            Mentor match coming soon...
          </p>
        )}

        {notice && (
          <p role="status" className="mb-4 text-sm">
            {notice}
          </p>
        )}

        <div className="grid items-stretch gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
          <div className="min-w-0">
            <GoalCompleteCard percent={shownPercent} compact />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {visibleActions.map((action, index) => (
              <ActionCard
                key={action.id}
                taskNum={index + 1}
                label={action.label}
                onClick={() => handleAction(action.id)}
                compact
              />
            ))}
          </div>
        </div>
      </div>

      {openCard === "meeting" && (
        <LogMeetingModal
          onClose={closeCard}
          onLogMeeting={handleLogMeeting}
        />
      )}

      {openCard === "add" && (
        <AddGoalModal onClose={closeCard} onAddGoal={handleAddGoal} />
      )}

      {openCard === "update" && (
        <UpdateGoalModal
          onClose={closeCard}
          goals={goals}
          onUpdateGoal={handleUpdateGoal}
        />
      )}
    </main>
  );
};

export default GoalsActionPage;