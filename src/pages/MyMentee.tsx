import { useEffect, useState } from "react";
import { Link } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import InfoCard from "../components/InfoCard";
import {
  readMatchingProfile,
  type MatchingProfile,
} from "../MatchingData";
import { DAYS, SLOTS } from "../types";

type PageState =
  | { status: "loading" }
  | { status: "unmatched" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      uid: string;
      mentee: MatchingProfile;
    };

export default function MyMentee() {
  const [state, setState] = useState<PageState>({
    status: "loading",
  });

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;

    async function loadMentee(uid: string, requestId: number) {
      const isCurrent = () =>
        active &&
        requestId === requestNumber &&
        auth.currentUser?.uid === uid;

      const fail = (message: string) =>
        setState({ status: "error", message });

      try {
        const mentorSnapshot = await getDocFromServer(
          doc(db, "users", uid)
        );

        if (!isCurrent()) return;

        if (
          !mentorSnapshot.exists() ||
          mentorSnapshot.data().role !== "mentor"
        ) {
          fail(
            "Sign in with a registered mentor account to view your mentee."
          );
          return;
        }

        const menteeId: unknown =
          mentorSnapshot.data().menteeId;

        if (menteeId == null || menteeId === "") {
          setState({ status: "unmatched" });
          return;
        }

        if (
          typeof menteeId !== "string" ||
          !menteeId.trim() ||
          menteeId.includes("/")
        ) {
          fail(
            "Your mentee match needs review. Please contact an administrator."
          );
          return;
        }

        const menteeSnapshot = await getDocFromServer(
          doc(db, "users", menteeId)
        );

        if (!isCurrent()) return;

        const mentee = menteeSnapshot.exists()
          ? readMatchingProfile(
              menteeSnapshot.id,
              menteeSnapshot.data()
            )
          : null;

        if (
          !mentee ||
          mentee.role !== "mentee" ||
          mentee.mentorId !== uid ||
          mentee.invalidAssignment
        ) {
          fail(
            "Your mentee match needs review. Please contact an administrator."
          );
          return;
        }

        setState({
          status: "ready",
          uid,
          mentee,
        });
      } catch (cause) {
        if (!isCurrent()) return;

        console.error("Loading assigned mentee failed:", cause);

        fail(
          "Unable to load your mentee's profile. Try again or ask an administrator to check the match."
        );
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!active) return;

      const requestId = ++requestNumber;
      setState({ status: "loading" });

      if (!user) {
        setState({
          status: "error",
          message: "Please sign in to view your mentee.",
        });
        return;
      }

      void loadMentee(user.uid, requestId);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [retry]);

  const mentee =
    state.status === "ready" &&
    auth.currentUser?.uid === state.uid
      ? state.mentee
      : null;

  if (!mentee) {
    if (state.status === "unmatched") {
      return (
        <main className="flex flex-1 items-center justify-center bg-[#F2DDF2] px-6 py-8 text-[#39263F]">
          <h1
            role="status"
            className="m-0! text-center text-base! font-medium! tracking-normal! text-[#39263F]! sm:text-lg!"
          >
            MENTEE MATCH COMING SOON...
          </h1>
        </main>
      );
    }

    return (
      <main className="min-h-screen bg-[#eddcf2] p-6 text-left text-[#3a2540]">
        <h1 className="text-2xl font-semibold text-[#3a2540]!">
          My mentee
        </h1>

        <p
          role={state.status === "error" ? "alert" : "status"}
          className="mt-4"
        >
          {state.status === "error"
            ? state.message
            : "Loading your mentee's profile..."}
        </p>

        {state.status === "error" && (
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setRetry((previous) => previous + 1);
            }}
            className="mt-4 rounded-lg bg-[#b8dedb] px-5 py-2"
          >
            Try again
          </button>
        )}

        <Link
          to="/mentor-dashboard"
          className="mt-4 block text-sm underline"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  const selections = new Set(mentee.availability);

  return (
    <main className="min-h-screen bg-[#eddcf2] px-4 pb-12 pt-6 text-left text-[#3a2540]">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
        <div className="rounded-2xl bg-[#FFF9FF] p-6">
          <h1 className="text-3xl font-bold uppercase">
            {mentee.name || "Your mentee"}
          </h1>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <InfoCard
            title="Personal details"
            isEditing={false}
            rows={[
              {
                label: "Currently lives in",
                value: mentee.location,
                onChange: () => undefined,
              },
              {
                label: "Favorite color",
                value: mentee.favoriteColor,
                onChange: () => undefined,
              },
              {
                label: "3 words to describe their personality",
                value: mentee.personality,
                onChange: () => undefined,
              },
            ]}
          />

          <InfoCard
            title="Interests & goals"
            isEditing={false}
            rows={[
              {
                label: "Interested because",
                value: mentee.interest,
                onChange: () => undefined,
              },
              {
                label: "Goals to work on",
                value: mentee.goals,
                onChange: () => undefined,
              },
              {
                label: "Hobbies",
                value: mentee.hobbies,
                onChange: () => undefined,
              },
            ]}
          />
        </div>

        <section
          aria-labelledby="mentee-availability"
          className="rounded-2xl bg-[#FFF9FF] p-6"
        >
          <h2
            id="mentee-availability"
            className="mb-4 text-lg font-bold uppercase"
          >
            Availability
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <caption className="sr-only">
                {mentee.name}'s saved availability
              </caption>

              <thead>
                <tr className="bg-[#B8DEDA]">
                  <th
                    scope="col"
                    className="px-3 py-2 uppercase"
                  >
                    Day
                  </th>

                  {SLOTS.map((slot) => (
                    <th
                      key={slot.key}
                      scope="col"
                      className="px-3 py-2 text-center uppercase"
                    >
                      {slot.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {DAYS.map((day) => (
                  <tr
                    key={day}
                    className="border-b border-[#eddcf2]"
                  >
                    <th
                      scope="row"
                      className="px-3 py-2 font-normal uppercase"
                    >
                      {day}
                    </th>

                    {SLOTS.map((slot) => {
                      const available = selections.has(
                        `${day}-${slot.label}`
                      );

                      return (
                        <td
                          key={slot.key}
                          className="px-3 py-2 text-center"
                        >
                          <span aria-hidden="true">
                            {available ? "✓" : "—"}
                          </span>

                          <span className="sr-only">
                            {available
                              ? "Available"
                              : "Unavailable"}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}