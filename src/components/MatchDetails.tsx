import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../firebaseConfig";

interface Pairing {
  id: string;
  mentor: string;
  mentee: string;
  interests: string;
  availability: string;
  matched: boolean;
  matchedDate?: string;
  lastMeeting?: string;
}

interface Goal {
  id: string;
  title: string;
  date: string;
  completed: boolean;
}

interface Meeting {
  id: string;
  date: string;
  duration: string;
  notes: string;
}

export default function MatchDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch specific pairing details from Firestore
  useEffect(() => {
    if (!id) return;
    const fetchPairing = async () => {
      try {
        const docRef = doc(db, "pairings", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setPairing({ id: docSnap.id, ...(docSnap.data() as Omit<Pairing, "id">) });
        }
      } catch (err) {
        console.error("Error loading pairing details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPairing();
  }, [id]);

  // 2. Fetch live global goals and meetings for the oversight view
  useEffect(() => {
    const goalsQuery = query(collection(db, "goals"), orderBy("createdAt", "desc"));
    const unsubGoals = onSnapshot(goalsQuery, (snapshot) => {
      setGoals(
        snapshot.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title ?? ""),
          date: String(d.data().date ?? ""),
          completed: Boolean(d.data().completed),
        }))
      );
    });

    const meetingsQuery = query(collection(db, "meetings"), orderBy("createdAt", "desc"));
    const unsubMeetings = onSnapshot(meetingsQuery, (snapshot) => {
      setMeetings(
        snapshot.docs.map((d) => ({
          id: d.id,
          date: String(d.data().date ?? ""),
          duration: String(d.data().duration ?? ""),
          notes: String(d.data().notes ?? ""),
        }))
      );
    });

    return () => {
      unsubGoals();
      unsubMeetings();
    };
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F2E3F3] p-8 font-sans text-slate-800">
        <p>Loading match details...</p>
      </main>
    );
  }

  if (!pairing) {
    return (
      <main className="min-h-screen bg-[#F2E3F3] p-8 font-sans text-slate-800">
        <p className="mb-4">Pairing not found.</p>
        <button
          onClick={() => navigate("/admin-matching")}
          className="rounded bg-white px-4 py-2 text-xs font-bold shadow-sm"
        >
          ← BACK TO MATCHING
        </button>
      </main>
    );
  }

  const completedCount = goals.filter((g) => g.completed).length;
  const percentage = goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0;

  return (
    <main className="min-h-screen bg-[#F2E3F3] p-8 font-sans text-slate-800 [color-scheme:light]">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => navigate("/admin-matching")}
          className="mb-6 text-xs font-bold text-slate-700 hover:underline"
        >
          ← BACK TO MATCHING
        </button>

        <h1 className="mb-6 text-2xl font-extrabold tracking-wide text-slate-800">
          MATCH DETAILS
        </h1>

        {/* Pairing Summary Card */}
        <div className="mb-8 grid grid-cols-1 gap-6 rounded-2xl border border-purple-200 bg-white p-6 shadow-sm md:grid-cols-2">
          <div className="flex items-center gap-4 border-b pb-4 md:border-b-0 md:border-r md:pb-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAD5EE] text-lg font-bold">
              {pairing.mentor.charAt(0)}
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">MENTOR</span>
              <h2 className="text-base font-extrabold text-slate-800">{pairing.mentor}</h2>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D5F0E3] text-lg font-bold">
                {pairing.mentee.charAt(0)}
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">MENTEE</span>
                <h2 className="text-base font-extrabold text-slate-800">{pairing.mentee}</h2>
              </div>
            </div>

            <div className="text-right text-xs font-bold text-slate-500">
              <p>MATCHED ON: {pairing.matchedDate ?? "N/A"}</p>
              <p className="mt-1">LAST MEETING: {pairing.lastMeeting ?? "N/A"}</p>
            </div>
          </div>
        </div>

        {/* Past Meetings & Goals Section */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Past Meetings */}
          <section className="flex flex-col gap-4 lg:col-span-6">
            <h2 className="text-base font-extrabold tracking-wide text-slate-800">
              PAST MEETINGS ({meetings.length})
            </h2>

            {meetings.length === 0 ? (
              <div className="rounded-2xl border border-purple-200 bg-white p-6 text-center text-xs font-semibold text-slate-400 shadow-sm">
                No meetings logged yet.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {meetings.map((m) => (
                  <div key={m.id} className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700">DATE: {m.date}</span>
                      <span className="rounded bg-[#D5F0E3] px-2 py-0.5 text-[10px] font-bold text-slate-800">
                        {m.duration}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">{m.notes || "No notes provided."}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Goals Overview */}
          <section className="flex flex-col gap-4 lg:col-span-6">
            <h2 className="text-base font-extrabold tracking-wide text-slate-800">
              GOALS ({goals.length})
            </h2>

            <div className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>GOAL COMPLETION</span>
                <span>{percentage}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAD5EE]">
                <div
                  className="h-full bg-purple-800 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] font-bold text-slate-400">
                {completedCount} OF {goals.length} COMPLETED
              </p>
            </div>

            {goals.length === 0 ? (
              <div className="rounded-2xl border border-purple-200 bg-white p-6 text-center text-xs font-semibold text-slate-400 shadow-sm">
                No goals created yet.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {goals.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-2xl border border-purple-200 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <h3 className="text-xs font-bold text-slate-800">{g.title}</h3>
                      <p className="mt-0.5 text-[10px] font-bold text-slate-400">TARGET: {g.date}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold tracking-wider ${
                        g.completed ? "bg-[#D5F0E3] text-slate-800" : "bg-[#EAD5EE] text-slate-700"
                      }`}
                    >
                      {g.completed ? "COMPLETED" : "NOT COMPLETED"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}