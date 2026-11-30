//These two functions handle the percentage and update list for the meeting and goal updats

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebaseConfig";
import { subscribeMentorGoals} from "./GoalsData";
import type { Goal } from "./GoalsData";

export function useMentorGoals() {
  const [uid, setUid] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? "");
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!uid) return;
    return subscribeMentorGoals(
      uid,
      (data) => {
        setGoals(data);
        setError("");
        setLoaded(true);
      },
      () => {
        setError("Unable to load your goals. Check your connection and refresh.");
        setLoaded(true);
      }
    );
  }, [uid]);

  const completedCount = goals.filter((goal) => goal.completed).length;
  const percent = goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0;

  return {
    uid,
    goals,
    completedCount,
    percent,
    error,
    signedOut: authReady && !uid,
    loading: !authReady || (uid !== "" && !loaded),
  };
}