import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";

import { auth, db } from "../firebaseConfig";
import ActionCard from "./ActionCard";
import GoalCompleteCard from "./GoalCompleteCard";
import {
  LogMeetingModal,
  AddGoalModal,
  UpdateGoalModal,
} from "./GoalModals";
import { useMentorGoals } from "../GoalsHandler";
import { addGoal, logMeeting, setGoalCompleted } from "../GoalsData";

type Modal = "meeting" | "add" | "update" | "items";

const actions: { id: Modal; label: string }[] = [
  { id: "meeting", label: "LOG MEETING" },
  { id: "add", label: "ADD GOAL" },
  { id: "update", label: "UPDATE GOAL" },
  { id: "items", label: "VIEW ACTION ITEMS" },
];

interface ActionItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

function ActionItemsDialog({
  uid,
  onClose,
}: {
  uid: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [result, setResult] = useState<{
    uid: string;
    items: ActionItem[];
    error: string;
  }>({
    uid: "",
    items: [],
    error: "",
  });

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();

    return () => dialog.close();
  }, []);

  useEffect(() => {
    let active = true;

    const isCurrent = () =>
      active && auth.currentUser?.uid === uid;

    const unsubscribe = onSnapshot(
      query(
        collection(db, "actionItems"),
        where("menteeId", "==", uid)
      ),
      (snapshot) => {
        if (!isCurrent()) return;

        const items = snapshot.docs.map((document) => {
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
            completed: data.status === "completed",
          };
        });

        setResult({
          uid,
          items,
          error: "",
        });
      },
      (cause) => {
        if (!isCurrent()) return;

        console.error("Loading mentee action items failed:", cause);

        setResult({
          uid,
          items: [],
          error:
            "Unable to load your action items. Close this window and try again.",
        });
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [uid]);

  const ready =
    result.uid === uid && auth.currentUser?.uid === uid;

  const completed = result.items.filter(
    (item) => item.completed
  ).length;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="mentee-action-items-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[85svh] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-[#e4cce7] bg-[#FFF9FF] p-6 text-left text-[#39263F] shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-4">
        <h2
          id="mentee-action-items-title"
          className="m-0 text-xl font-medium text-[#39263F]!"
        >
          ACTION ITEMS
        </h2>

        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-xs underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          CLOSE
        </button>
      </div>

      <p className="mt-3 text-sm">
        Read only. Your mentor updates these statuses.
      </p>

      {!ready ? (
        <p role="status" className="mt-6 text-sm">
          Loading action items...
        </p>
      ) : result.error ? (
        <p role="alert" className="mt-6 text-sm text-red-700">
          {result.error}
        </p>
      ) : (
        <>
          <p className="mb-5 mt-3 text-xs">
            {completed} OF {result.items.length} COMPLETED
          </p>

          {result.items.length === 0 ? (
            <p className="text-sm">
              No action items have been assigned yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {result.items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-[#e4cce7] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="break-words font-medium">
                      {item.title}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        item.completed
                          ? "bg-[#B8DEDA]"
                          : "bg-[#eeddef]"
                      }`}
                    >
                      {item.completed
                        ? "COMPLETED"
                        : "NOT COMPLETED"}
                    </span>
                  </div>

                  {item.description && (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm">
                      {item.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </dialog>
  );
}

export default function MenteeGoals() {
  const [activeModal, setActiveModal] = useState<Modal | null>(
    null
  );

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
    uid &&
      auth.currentUser?.uid === uid &&
      role === "mentee"
  );

  function requireMentorId() {
    if (!mentorId) {
      throw new Error(
        "Your mentor match has not been assigned yet."
      );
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
    await logMeeting(
      requireMentorId(),
      date,
      duration,
      notes
    );
  }

  async function handleUpdateGoal(
    id: string,
    completed: boolean
  ) {
    await setGoalCompleted(id, completed);
  }

  function openAction(id: Modal) {
    setNotice("");

    if (loading) {
      setNotice(
        "Loading your account. Please try again shortly."
      );
      return;
    }

    if (!currentAccount) {
      setNotice(
        error || "Please sign in with your mentee account."
      );
      return;
    }

    if (
      id !== "items" &&
      (error || unpaired || !mentorId)
    ) {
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
    <div className="bg-[#F2DDF2]">
      <div className="flex flex-col px-6 pb-10 bg-[#F2DDF2] md:h-[calc(100vh-5rem)] md:overflow-y-auto md:px-48">
        <h1 className="text-4xl text-[#39263F] font-bold my-10">
          GOALS
        </h1>

        {error && (
          <p
            role="alert"
            className="mb-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {unpaired && (
          <p
            role="status"
            className="mb-4 text-sm text-[#39263F]"
          >
            Mentor match coming soon...
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="mb-4 text-sm text-[#39263F]"
          >
            {notice}
          </p>
        )}

        <div className="flex min-h-0 flex-1 flex-col gap-10 md:flex-row">
          <div className="flex md:min-h-0 md:w-2/5">
            <GoalCompleteCard percent={percent} />
          </div>

          <div className="flex flex-col font-semibold gap-5 md:min-h-0 md:w-3/5">
            {actions.map((action, index) => (
              <ActionCard
                key={action.id}
                taskNum={index + 1}
                label={action.label}
                onClick={() => openAction(action.id)}
              />
            ))}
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

        {currentAccount && activeModal === "items" && (
          <ActionItemsDialog
            uid={uid}
            onClose={closeModal}
          />
        )}
      </div>
    </div>
  );
}