
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebaseConfig";

export interface Goal {
  id: string;
  title: string;
  date: string;
  completed: boolean;
  createdAt: number;
}

//this interface helps record the timestamp
export interface Meeting {
  id: string;
  date: string;
  duration: string;
  notes: string;
  createdAt: number;
}

function toMillis(value: unknown): number {
  return value instanceof Timestamp ? value.toMillis() : Date.now();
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
          createdAt: toMillis(data.createdAt),
        };
      });
      goals.sort((a, b) => b.createdAt - a.createdAt);
      onData(goals);
    },
    (cause) => {
      console.error("Failed to load goals:", cause);
      onError();
    }
  );
}

export function subscribeMentorMeetings(
  mentorId: string,
  onData: (meetings: Meeting[]) => void,
  onError: () => void
) {
  return onSnapshot(
    query(collection(db, "meetings"), where("mentorId", "==", mentorId)),
    (snapshot) => {
      const meetings = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          id: item.id,
          date: String(data.date ?? ""),
          duration: String(data.duration ?? ""),
          notes: String(data.notes ?? ""),
          createdAt: toMillis(data.createdAt),
        };
      });
      meetings.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      onData(meetings);
    },
    (cause) => {
      console.error("Failed to load meetings:", cause);
      onError();
    }
  );
}