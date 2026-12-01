import {
  collection,
  doc,
  getDocs,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebaseConfig";

export interface VolunteerTask {
  id: string;
  title: string;
  description: string;
  // The time slot feature...
  dateTime: string;
  claimedBy: string | null;
}

//Will load all the abailable Volunteer tasks
export async function loadVolunteerTasks(): Promise<VolunteerTask[]> {
  const snapshot = await getDocs(collection(db, "volunteerTasks"));
  return snapshot.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: data.title ?? "",
      description: data.description ?? "",
      dateTime: data.dateTime ?? "",
      claimedBy: data.claimedBy || null,
    };
  });
}

//This willcheck the cases if a mentor claims this task
// Returns true if this mentor got the task, false if someone else claimed it first.
// The transaction re-reads the task, so two mentors can't both claim it.
export async function claimVolunteerTask(taskId: string, uid: string): Promise<boolean> {
  const taskRef = doc(db, "volunteerTasks", taskId);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(taskRef);
    const current: string | null = snapshot.data()?.claimedBy || null;
    if (current !== null) {
      return current === uid;
    }

    transaction.update(taskRef, { claimedBy: uid, claimedAt: serverTimestamp() });
    return true;
  });
}