import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import { auth, db } from "./firebaseConfig";
import { subscribeMentorGoals } from "./GoalsData";
import type { Goal } from "./GoalsData";

interface GoalsState {
  uid: string;
  mentorId: string;
  goals: Goal[];
  status: "loading" | "ready" | "signed-out" | "error";
  error: string;
  unpaired: boolean;
}

export function useMentorGoals() {
  const [state, setState] = useState<GoalsState>(() => ({
    uid: "",
    mentorId: "",
    goals: [],
    status: "loading",
    error: "",
    unpaired: false,
  }));

  useEffect(() => {
    let active = true;
    let requestNumber = 0;
    let stopGoals: (() => void) | undefined;

    const stopAuth = onAuthStateChanged(auth, (user) => {
      const requestId = ++requestNumber;
      stopGoals?.();
      stopGoals = undefined;

      const uid = user?.uid ?? "";
      const empty: GoalsState = {
        uid,
        mentorId: "",
        goals: [],
        status: user ? "loading" : "signed-out",
        error: "",
        unpaired: false,
      };

      if (!active) return;
      setState(empty);
      if (!user) return;

      const isCurrent = () =>
        active &&
        requestId === requestNumber &&
        auth.currentUser?.uid === uid;

      async function load() {
        try {
          const snapshot = await getDocFromServer(doc(db, "users", uid));
          if (!isCurrent()) return;
          if (!snapshot.exists()) throw new Error("Profile not found.");

          const profile = snapshot.data();
          let mentorId = "";

          if (profile.role === "mentor") {
            mentorId = uid;
          } else if (profile.role === "mentee") {
            mentorId =
              typeof profile.mentorId === "string"
                ? profile.mentorId.trim()
                : "";
          } else {
            throw new Error("Unsupported role.");
          }

          if (!mentorId) {
            setState({ ...empty, status: "ready", unpaired: true });
            return;
          }

          stopGoals = subscribeMentorGoals(
            mentorId,
            (goals) => {
              if (!isCurrent()) return;
              setState({ ...empty, mentorId, goals, status: "ready" });
            },
            () => {
              if (!isCurrent()) return;
              setState({
                ...empty,
                mentorId,
                status: "error",
                error: "Unable to load your goals. Check your connection and refresh.",
              });
            }
          );
        } catch (cause) {
          if (!isCurrent()) return;
          console.error("Goal access lookup failed:", cause);
          setState({
            ...empty,
            status: "error",
            error: "Unable to load your goals. Check your connection and refresh.",
          });
        }
      }

      void load();
    });

    return () => {
      active = false;
      requestNumber++;
      stopGoals?.();
      stopAuth();
    };
  }, []);

  const completedCount = state.goals.filter((goal) => goal.completed).length;
  const percent =
    state.goals.length > 0
      ? Math.round((completedCount / state.goals.length) * 100)
      : 0;

  return {
    uid: state.uid,
    mentorId: state.mentorId,
    goals: state.goals,
    completedCount,
    percent,
    error: state.error,
    unpaired: state.unpaired,
    signedOut: state.status === "signed-out",
    loading: state.status === "loading",
  };
}
