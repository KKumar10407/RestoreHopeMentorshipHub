import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  Timestamp,
} from "firebase/firestore";
import type { Transaction } from "firebase/firestore";
import { auth, db } from "./firebaseConfig";

export interface Goal {
  id: string;
  title: string;
  date: string;
  completed: boolean;
  createdAt: number;
}

export interface Meeting {
  id: string;
  date: string;
  duration: string;
  notes: string;
  createdAt: number;
}

function toMillis(value: unknown): number {
  return value instanceof Timestamp ? value.toMillis() : 0;
}

async function writerContext(
  transaction: Transaction,
  mentorId: string,
  uid: string
) {
  const actor = await transaction.get(doc(db, "users", uid));

  if (!actor.exists()) {
    throw new Error("Your profile was not found.");
  }

  const profile = actor.data();

  if (profile.role === "mentor" && mentorId === uid) {
    return {
      role: "mentor" as const,
      mentor: profile,
    };
  }

  if (
    profile.role === "mentee" &&
    profile.mentorId === mentorId
  ) {
    const mentor = await transaction.get(
      doc(db, "users", mentorId)
    );

    if (
      mentor.exists() &&
      mentor.data().role === "mentor" &&
      mentor.data().menteeId === uid
    ) {
      return {
        role: "mentee" as const,
        mentor: mentor.data(),
      };
    }
  }

  throw new Error(
    "Your mentor pairing could not be confirmed."
  );
}

export async function addGoal(
  mentorId: string,
  title: string,
  date: string
) {
  const uid = auth.currentUser?.uid;

  if (!uid) {
    throw new Error("Sign in before creating a goal.");
  }

  const cleanTitle = title.trim();
  const cleanDate = date.trim() || "No target date";

  if (
    !mentorId ||
    !cleanTitle ||
    cleanTitle.length > 120 ||
    cleanDate.length > 30
  ) {
    throw new Error(
      "Check the goal title and target date."
    );
  }

  const goalRef = doc(collection(db, "goals"));

  await runTransaction(db, async (transaction) => {
    const context = await writerContext(
      transaction,
      mentorId,
      uid
    );

    if (auth.currentUser?.uid !== uid) {
      throw new Error("Your account changed. Try again.");
    }

    transaction.set(goalRef, {
      title: cleanTitle,
      date: cleanDate,
      completed: false,
      mentorId,
      createdBy: uid,
      createdByRole: context.role,
      createdAt: serverTimestamp(),
    });
  });
}

export async function logMeeting(
  mentorId: string,
  date: string,
  duration: string,
  notes: string
) {
  const uid = auth.currentUser?.uid;

  if (!uid) {
    throw new Error("Sign in before logging a meeting.");
  }

  const cleanDate = date.trim();
  const cleanDuration = duration.trim();
  const cleanNotes = notes.trim();

  if (
    !mentorId ||
    !cleanDate ||
    cleanDate.length > 30 ||
    !cleanDuration ||
    cleanDuration.length > 30 ||
    cleanNotes.length > 500
  ) {
    throw new Error(
      "Check the meeting date, duration, and notes."
    );
  }

  const meetingRef = doc(collection(db, "meetings"));

  await runTransaction(db, async (transaction) => {
    const context = await writerContext(
      transaction,
      mentorId,
      uid
    );

    const savedMenteeId = context.mentor.menteeId;

    const menteeId =
      typeof savedMenteeId === "string"
        ? savedMenteeId
        : "";

    if (
      savedMenteeId != null &&
      typeof savedMenteeId !== "string"
    ) {
      throw new Error(
        "Your mentee pairing could not be confirmed."
      );
    }

    if (menteeId) {
      const mentee = await transaction.get(
        doc(db, "users", menteeId)
      );

      if (
        !mentee.exists() ||
        mentee.data().role !== "mentee" ||
        mentee.data().mentorId !== mentorId
      ) {
        throw new Error(
          "Your mentee pairing could not be confirmed."
        );
      }
    }

    if (auth.currentUser?.uid !== uid) {
      throw new Error("Your account changed. Try again.");
    }

    transaction.set(meetingRef, {
      date: cleanDate,
      duration: cleanDuration,
      notes: cleanNotes,
      mentorId,
      menteeId,
      loggedBy: uid,
      createdAt: serverTimestamp(),
    });
  });
}

export async function setGoalCompleted(
  goalId: string,
  completed: boolean
) {
  await updateDoc(doc(db, "goals", goalId), {
    completed,
  });
}

export function subscribeMentorGoals(
  mentorId: string,
  onData: (goals: Goal[]) => void,
  onError: () => void
) {
  return onSnapshot(
    query(
      collection(db, "goals"),
      where("mentorId", "==", mentorId)
    ),
    (snapshot) => {
      const goals = snapshot.docs.map((item): Goal => {
        const data = item.data();

        return {
          id: item.id,
          title: String(data.title ?? ""),
          date: String(data.date ?? ""),
          completed: data.completed === true,
          createdAt: toMillis(data.createdAt),
        };
      });

      goals.sort(
        (a, b) =>
          b.createdAt - a.createdAt ||
          a.id.localeCompare(b.id)
      );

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
    query(
      collection(db, "meetings"),
      where("mentorId", "==", mentorId)
    ),
    (snapshot) => {
      const meetings = snapshot.docs.map(
        (item): Meeting => {
          const data = item.data();

          return {
            id: item.id,
            date: String(data.date ?? ""),
            duration: String(data.duration ?? ""),
            notes: String(data.notes ?? ""),
            createdAt: toMillis(data.createdAt),
          };
        }
      );

      meetings.sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.createdAt - a.createdAt ||
          a.id.localeCompare(b.id)
      );

      onData(meetings);
    },
    (cause) => {
      console.error("Failed to load meetings:", cause);
      onError();
    }
  );
}