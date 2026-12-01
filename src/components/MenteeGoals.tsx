import { useState } from "react";
import { useNavigate } from "react-router";
import { auth } from "../firebaseConfig";
import ActionCard from "./ActionCard";
import GoalCompleteCard from "./GoalCompleteCard";
import {
  LogMeetingModal,
  AddGoalModal,
  UpdateGoalModal,
} from "./GoalModals";
import { useMentorGoals } from "../GoalsHandler";
import { addGoal, logMeeting, setGoalCompleted } from "../GoalsData";

type Modal = "meeting" | "add" | "update";
type ActionId = Modal | "items";

const actions: { id: ActionId; label: string }[] = [
  { id: "meeting", label: "LOG MEETING" },
  { id: "add", label: "ADD GOAL" },
  { id: "update", label: "UPDATE GOAL" },
  { id: "items", label: "VIEW ACTION ITEMS" },
];

export default function MenteeGoals() {
  const navigate = useNavigate();

  const [activeModal, setActiveModal] = useState<Modal | null>(null);
  const [notice, setNotice] = useState("");

  const {
    uid,
    role,
    goals,
    mentorId,
    percent,
    loading,
    unpaired,
    error,
  } = useMentorGoals();

  const currentAccount = Boolean(
    uid && auth.currentUser?.uid === uid && role === "mentee"
  );

  function requireMentorId() {
    if (!mentorId) {
      throw new Error("Your mentor match has not been assigned yet.");
    }

    return mentorId;
  }

  async function handleAddGoal(title: string, date: string) {
    await addGoal(
      requireMentorId(),
      title.toUpperCase(),
      date.toUpperCase()
    );
  }

  async function handleLogMeeting(
    date: string,
    duration: string,
    notes: string
  ) {
    await logMeeting(requireMentorId(), date, duration, notes);
  }

  async function handleUpdateGoal(id: string, completed: boolean) {
    await setGoalCompleted(id, completed);
  }

  function openAction(id: ActionId) {
    setNotice("");

    if (loading) {
      setNotice("Loading your account. Please try again shortly.");
      return;
    }

    if (!currentAccount) {
      setNotice(error || "Please sign in with your mentee account.");
      return;
    }

    if (id === "items") {
      void navigate("/mentee/action-items");
      return;
    }

    if (error || unpaired || !mentorId) {
      setNotice(
        error || "Your mentor match has not been assigned yet."
      );
      return;
    }

    setActiveModal(id);
  }

  const closeModal = () => setActiveModal(null);

  const canUseGoalForms =
    currentAccount &&
    !loading &&
    !unpaired &&
    !error &&
    Boolean(mentorId);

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
            <GoalCompleteCard percent={percent} compact />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {actions.map((action, index) => (
              <ActionCard
                key={action.id}
                taskNum={index + 1}
                label={action.label}
                onClick={() => openAction(action.id)}
                compact
              />
            ))}
          </div>
        </div>
      </div>

      {canUseGoalForms && activeModal === "meeting" && (
        <LogMeetingModal
          onClose={closeModal}
          onLogMeeting={handleLogMeeting}
        />
      )}

      {canUseGoalForms && activeModal === "add" && (
        <AddGoalModal
          onClose={closeModal}
          onAddGoal={handleAddGoal}
        />
      )}

      {canUseGoalForms && activeModal === "update" && (
        <UpdateGoalModal
          onClose={closeModal}
          goals={goals}
          onUpdateGoal={handleUpdateGoal}
        />
      )}
    </main>
  );
}