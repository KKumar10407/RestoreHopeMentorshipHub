import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import InfoCard from "../components/InfoCard";
import { DAYS, SLOTS, emptyAvailability } from "../types";
import type { Availability, UserProfile } from "../types";

type MentorState =
  | { status: "loading" }
  | { status: "unpaired" }
  | { status: "error" }
  | { status: "paired"; mentor: UserProfile };

const text = (v: unknown) => (typeof v === "string" ? v : "");

function readAvailability(value: unknown): Availability {
  const result = emptyAvailability();
  const selected = new Set<unknown>(Array.isArray(value) ? value : []);
  for (const day of DAYS) {
    for (const slot of SLOTS) {
      result[day][slot.key] = selected.has(day + "-" + slot.label);
    }
  }
  return result;
}

function readMentor(d: Record<string, unknown>): UserProfile {
  return {
    name:
      text(d.name).trim() ||
      [text(d.firstName), text(d.lastName)].join(" ").trim(),
    role: "mentor",
    location: text(d.location),
    favoriteColor: text(d.favoriteColor),
    personality: text(d.personality),
    interest: text(d.interest),
    goals: text(d.goals),
    hobbies: text(d.hobbies),
    availability: readAvailability(d.availability),
  };
}

export default function MyMentor() {
  const [state, setState] = useState<MentorState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await auth.authStateReady();
        const user = auth.currentUser;
        if (!user) throw new Error("Not signed in");

        // The signed-in mentee's own doc says who their mentor is.
        const me = await getDoc(doc(db, "users", user.uid));
        const mentorId = text(me.data()?.mentorId);

        if (!mentorId) {
          if (!cancelled) setState({ status: "unpaired" });
          return;
        }

        const mentorSnap = await getDoc(doc(db, "users", mentorId));
        if (!mentorSnap.exists()) {
          if (!cancelled) setState({ status: "unpaired" });
          return;
        }

        if (!cancelled) {
          setState({ status: "paired", mentor: readMentor(mentorSnap.data()) });
        }
      } catch (err) {
        console.error("Mentor loading failed:", err);
        if (!cancelled) setState({ status: "error" });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <main className="min-h-screen bg-[#eddcf2] p-6 text-[#3a2540]">
        <p role="status">Loading...</p>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="min-h-screen bg-[#eddcf2] p-6 text-[#3a2540]">
        <p role="alert">We couldn't load your mentor. Please try again.</p>
      </main>
    );
  }

  if (state.status === "unpaired") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#eddcf2] text-[#3a2540]">
        <h1 className="text-2xl font-bold">MENTOR MATCH COMING SOON...</h1>
      </main>
    );
  }

  const m = state.mentor;
  const noop = () => {};

  return (
    <main className="min-h-screen bg-[#eddcf2] px-4 pb-12 pt-6 text-[#3a2540]">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
        {/* Name card (read-only, no edit button) */}
        <div className="rounded-2xl bg-[#FFF9FF] p-6">
          <h1 className="text-3xl font-bold uppercase">{m.name || "Your mentor"}</h1>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <InfoCard
            title="Personal details"
            isEditing={false}
            rows={[
              { label: "Currently lives in", value: m.location, onChange: noop },
              { label: "Favorite color", value: m.favoriteColor, onChange: noop },
              {
                label: "3 words to describe their personality",
                value: m.personality,
                onChange: noop,
              },
            ]}
          />

          <InfoCard
            title="Interests & goals"
            isEditing={false}
            rows={[
              { label: "Interested because", value: m.interest, onChange: noop },
              { label: "Goals to work on", value: m.goals, onChange: noop },
              { label: "Hobbies", value: m.hobbies, onChange: noop },
            ]}
          />
        </div>

        {/* Availability (read-only, no edit button) */}
        <div className="rounded-2xl bg-[#FFF9FF] p-6">
          <h2 className="mb-4 text-lg font-bold uppercase">Availability</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#B8DEDA]">
                  <th className="px-3 py-2 uppercase">Day</th>
                  {SLOTS.map((slot) => (
                    <th key={slot.key} className="px-3 py-2 text-center uppercase">
                      {slot.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => (
                  <tr key={day} className="border-b border-[#eddcf2]">
                    <td className="px-3 py-2 uppercase">{day}</td>
                    {SLOTS.map((slot) => (
                      <td key={slot.key} className="px-3 py-2 text-center">
                        {m.availability[day][slot.key] ? "✓" : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}