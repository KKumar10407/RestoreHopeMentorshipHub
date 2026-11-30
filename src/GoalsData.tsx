
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebaseConfig";

export interface Goal {
  id: string;
  title: string;
  date: string;
  completed: boolean;
}

export async function addGoal(mentorId: string, title: string, date: string) {
  await addDoc(collection(db, "goals"), {
    title,
    date,
    completed: false,
    mentorId,
    createdAt: serverTimestamp(),
  });
}

export async function logMeeting(
  mentorId: string,
  date: string,
  duration: string,
  notes: string
) {
  await addDoc(collection(db, "meetings"), {
    date,
    duration,
    notes,
    mentorId,
    createdAt: serverTimestamp(),
  });
}

export async function setGoalCompleted(goalId: string, completed: boolean) {
  await updateDoc(doc(db, "goals", goalId), { completed });
}

// Live list of this mentor's goals, so the completion circle updates on its own.
export function subscribeMentorGoals(
  mentorId: string,
  onData: (goals: Goal[]) => void,
  onError: () => void
) {
  return onSnapshot(
    query(collection(db, "goals"), where("mentorId", "==", mentorId)),
    (snapshot) => {
      const goals = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          id: item.id,
          title: String(data.title ?? ""),
          date: String(data.date ?? ""),
          completed: Boolean(data.completed),
        };
      });
      goals.sort(
        (a, b) => Number(a.completed) - Number(b.completed) || a.title.localeCompare(b.title)
      );
      onData(goals);
    },
    (cause) => {
      console.error("Failed to load goals:", cause);
      onError();
    }
  );
}