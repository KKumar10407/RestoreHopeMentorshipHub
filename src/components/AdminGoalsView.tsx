import { useEffect, useState } from "react";
import { Link } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

interface Profile {
  id: string;
  name: string;
  role: "mentor" | "mentee" | null;
  mentorId: string;
  menteeId: string;
}

interface Goal {
  id: string;
  title: string;
  date: string;
  completed: boolean;
  mentorId: string;
  createdAt: number;
}

interface Meeting {
  id: string;
  date: string;
  duration: string;
  notes: string;
  mentorId: string;
  menteeId: string;
  loggedBy: string;
  participantsRecorded: boolean;
  createdAt: number;
}

interface ViewData {
  uid: string;
  goals: Goal[];
  meetings: Meeting[];
  profiles: Profile[];
  pending: {
    goals: boolean;
    meetings: boolean;
    profiles: boolean;
  };
  errors: {
    goals: string;
    meetings: string;
    profiles: string;
  };
}

const text = (value: unknown): string =>
  typeof value === "string" ? value : "";

const millis = (value: unknown): number =>
  value instanceof Timestamp ? value.toMillis() : 0;

function readGoal(
  id: string,
  data: Record<string, unknown>
): Goal {
  return {
    id,
    title: text(data.title) || "Untitled goal",
    date: text(data.date) || "No target date",
    completed: data.completed === true,
    mentorId: text(data.mentorId),
    createdAt: millis(data.createdAt),
  };
}

function readMeeting(
  id: string,
  data: Record<string, unknown>
): Meeting {
  return {
    id,
    date: text(data.date),
    duration: text(data.duration),
    notes: text(data.notes),
    mentorId: text(data.mentorId),
    menteeId: text(data.menteeId),
    loggedBy: text(data.loggedBy),
    participantsRecorded: typeof data.menteeId === "string",
    createdAt: millis(data.createdAt),
  };
}

function grouped<T>(
  items: T[],
  key: (item: T) => string
): T[][] {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const id = key(item);
    const group = groups.get(id) ?? [];

    group.push(item);
    groups.set(id, group);
  }

  return [...groups.values()];
}

function durationLabel(value: string): string {
  const trimmed = value.trim();

  return /^\d+(\.\d+)?$/.test(trimmed)
    ? `${trimmed} MIN`
    : trimmed || "Duration not recorded";
}

function currentMentee(
  mentorId: string,
  profiles: Map<string, Profile>
): Profile | null {
  const mentor = profiles.get(mentorId);
  const mentee = profiles.get(mentor?.menteeId ?? "");

  return mentor?.role === "mentor" &&
    mentee?.role === "mentee" &&
    mentee.mentorId === mentorId
    ? mentee
    : null;
}

function meetingPair(
  meeting: Meeting,
  profiles: Map<string, Profile>
) {
  // Use the saved participant for meetings that recorded one.
  if (meeting.participantsRecorded) {
    return {
      ...meeting,
      pairMenteeId: meeting.menteeId,
      usesCurrentMatch: false,
    };
  }

  // Older logs only saved mentorId.
  const mentee = currentMentee(meeting.mentorId, profiles);

  return {
    ...meeting,
    pairMenteeId: mentee?.id ?? "",
    usesCurrentMatch: Boolean(mentee),
  };
}

interface GoalSectionProps {
  goals: Goal[];
  profiles: Map<string, Profile>;
  nameFor: (id: string, fallback: string) => string;
}

function GoalSection({
  goals,
  profiles,
  nameFor,
}: GoalSectionProps) {
  const groups = grouped(goals, (goal) => goal.mentorId);

  groups.sort(
    (a, b) =>
      nameFor(a[0].mentorId, "").localeCompare(
        nameFor(b[0].mentorId, "")
      ) || a[0].mentorId.localeCompare(b[0].mentorId)
  );

  return (
    <section className="space-y-4">
      <h2 className="m-0! text-base! font-semibold! uppercase">
        SHARED GOALS BY MENTOR ({goals.length})
      </h2>

      {goals.length === 0 ? (
        <p className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-5 text-sm text-[#3c2941]/70">
          No goals have been created yet.
        </p>
      ) : (
        groups.map((group) => {
          const mentorId = group[0].mentorId;
          const mentee = currentMentee(mentorId, profiles);

          const completedCount = group.filter(
            (goal) => goal.completed
          ).length;

          return (
            <div
              key={mentorId || "unrecorded"}
              className="overflow-hidden rounded-2xl border border-[#e4cce7] bg-[#fffaff]"
            >
              <header className="space-y-1 border-b border-[#e4cce7] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0! text-sm! font-semibold! text-[#73457d]!">
                    MENTOR:{" "}
                    {nameFor(
                      mentorId,
                      mentorId
                        ? "Profile unavailable"
                        : "Not recorded"
                    )}
                  </h3>

                  <span className="text-[10px] uppercase">
                    {completedCount} OF {group.length} COMPLETED
                  </span>
                </div>

                {mentee && (
                  <p className="m-0! text-[11px] text-[#3c2941]/75">
                    Shared with mentee: {mentee.name}
                  </p>
                )}
              </header>

              <ul className="m-0! list-none divide-y divide-[#e4cce7] p-0!">
                {group.map((goal) => (
                  <li
                    key={goal.id}
                    className="flex items-start justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <h4 className="m-0! break-words text-sm! font-semibold!">
                        {goal.title}
                      </h4>

                      <p className="mt-1! text-[11px] uppercase text-[#3c2941]/70">
                        TARGET: {goal.date}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold uppercase ${
                        goal.completed
                          ? "bg-[#b8dedb]"
                          : "bg-[#f1def1]"
                      }`}
                    >
                      {goal.completed ? "COMPLETED" : "PENDING"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}

export default function AdminGoalsView() {
  const [data, setData] = useState<ViewData>({
    uid: "",
    goals: [],
    meetings: [],
    profiles: [],
    pending: {
      goals: true,
      meetings: true,
      profiles: true,
    },
    errors: {
      goals: "",
      meetings: "",
      profiles: "",
    },
  });

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;
    let stopListeners: (() => void)[] = [];

    const stopAuth = onAuthStateChanged(auth, (user) => {
      if (!active) {
        return;
      }

      const requestId = ++requestNumber;

      stopListeners.forEach((stop) => stop());
      stopListeners = [];

      const uid = user?.uid ?? "";

      setData({
        uid,
        goals: [],
        meetings: [],
        profiles: [],
        pending: {
          goals: Boolean(uid),
          meetings: Boolean(uid),
          profiles: Boolean(uid),
        },
        errors: {
          goals: uid
            ? ""
            : "Sign in as an administrator to view this page.",
          meetings: "",
          profiles: "",
        },
      });

      if (!uid) {
        return;
      }

      const isCurrent = () =>
        active &&
        requestId === requestNumber &&
        auth.currentUser?.uid === uid;

      const failed = (
        kind: "goals" | "meetings" | "profiles",
        cause: unknown
      ) => {
        if (!isCurrent()) {
          return;
        }

        console.error(`Loading ${kind} failed:`, cause);

        setData((previous) => ({
          ...previous,
          [kind]: [],
          pending: {
            ...previous.pending,
            [kind]: false,
          },
          errors: {
            ...previous.errors,
            [kind]: `Unable to load ${kind}. Please try again.`,
          },
        }));
      };

      stopListeners.push(
        onSnapshot(
          collection(db, "goals"),
          (snapshot) => {
            if (!isCurrent()) {
              return;
            }

            const goals = snapshot.docs
              .map((item) => readGoal(item.id, item.data()))
              .sort(
                (a, b) =>
                  b.createdAt - a.createdAt ||
                  a.id.localeCompare(b.id)
              );

            setData((previous) => ({
              ...previous,
              goals,
              pending: {
                ...previous.pending,
                goals: false,
              },
              errors: {
                ...previous.errors,
                goals: "",
              },
            }));
          },
          (cause) => failed("goals", cause)
        )
      );

      stopListeners.push(
        onSnapshot(
          collection(db, "meetings"),
          (snapshot) => {
            if (!isCurrent()) {
              return;
            }

            const meetings = snapshot.docs
              .map((item) =>
                readMeeting(item.id, item.data())
              )
              .sort(
                (a, b) =>
                  b.date.localeCompare(a.date) ||
                  b.createdAt - a.createdAt ||
                  a.id.localeCompare(b.id)
              );

            setData((previous) => ({
              ...previous,
              meetings,
              pending: {
                ...previous.pending,
                meetings: false,
              },
              errors: {
                ...previous.errors,
                meetings: "",
              },
            }));
          },
          (cause) => failed("meetings", cause)
        )
      );

      stopListeners.push(
        onSnapshot(
          query(
            collection(db, "users"),
            where("role", "in", ["mentor", "mentee"])
          ),
          (snapshot) => {
            if (!isCurrent()) {
              return;
            }

            const profiles = snapshot.docs.map(
              (item): Profile => {
                const profile = item.data();

                return {
                  id: item.id,
                  role:
                    profile.role === "mentor" ||
                    profile.role === "mentee"
                      ? profile.role
                      : null,
                  mentorId: text(profile.mentorId),
                  menteeId: text(profile.menteeId),
                  name:
                    text(profile.name).trim() ||
                    `${text(profile.firstName)} ${text(
                      profile.lastName
                    )}`.trim() ||
                    text(profile.email) ||
                    "Unnamed profile",
                };
              }
            );

            setData((previous) => ({
              ...previous,
              profiles,
              pending: {
                ...previous.pending,
                profiles: false,
              },
              errors: {
                ...previous.errors,
                profiles: "",
              },
            }));
          },
          (cause) => failed("profiles", cause)
        )
      );
    });

    return () => {
      active = false;
      requestNumber++;

      stopAuth();
      stopListeners.forEach((stop) => stop());
    };
  }, [retry]);

  const currentAccount =
    Boolean(data.uid) &&
    auth.currentUser?.uid === data.uid;

  const error = Object.values(data.errors)
    .filter(Boolean)
    .join(" ");

  const loading =
    !currentAccount ||
    Object.values(data.pending).some(Boolean);

  const goals = currentAccount ? data.goals : [];
  const meetings = currentAccount ? data.meetings : [];

  const profiles = new Map(
    (currentAccount ? data.profiles : []).map(
      (profile) => [profile.id, profile]
    )
  );

  const names = new Map(
    [...profiles.values()].map((profile) => [
      profile.id,
      profile.name,
    ])
  );

  const nameFor = (id: string, fallback: string) =>
    names.get(id) || fallback;

  const completedCount = goals.filter(
    (goal) => goal.completed
  ).length;

  const percentage = goals.length
    ? Math.round((completedCount / goals.length) * 100)
    : 0;

  const meetingGroups = grouped(
    meetings.map((meeting) =>
      meetingPair(meeting, profiles)
    ),
    (meeting) =>
      JSON.stringify([
        meeting.mentorId,
        meeting.pairMenteeId,
      ])
  );

  return (
    <main className="flex-1 bg-[#f1def1] p-5 text-left text-[#3c2941] [color-scheme:light] sm:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="m-0! text-2xl! font-semibold! tracking-normal! text-[#3c2941]!">
              ADMIN OVERSIGHT: GOALS & MEETINGS
            </h1>

            <p className="mt-1! text-xs font-medium uppercase text-[#3c2941]/75">
              Shared goals grouped by mentor and meetings
              grouped by mentor–mentee pair.
            </p>
          </div>

          <Link
            to="/admin-matching"
            className="text-xs font-bold hover:underline"
          >
            ← BACK TO MATCHING
          </Link>
        </header>

        {error ? (
          <div>
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                setRetry((previous) => previous + 1)
              }
              className="mt-3 min-h-11 rounded-lg bg-[#b8dedb] px-4 text-xs font-semibold"
            >
              TRY AGAIN
            </button>
          </div>
        ) : loading ? (
          <p role="status" className="text-sm">
            Loading data from Firebase...
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-5">
                <div className="mb-4 flex items-center justify-between gap-3 text-xs font-bold uppercase">
                  <span>OVERALL GOAL COMPLETION</span>

                  <span>
                    {percentage}% ({completedCount}/
                    {goals.length})
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="Overall goal completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="h-2 overflow-hidden rounded-full bg-[#e4cce7]"
                >
                  <div
                    className="h-full bg-[#73457d] transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              <GoalSection
                goals={goals}
                profiles={profiles}
                nameFor={nameFor}
              />
            </div>

            <section className="space-y-4">
              <h2 className="m-0! text-base! font-semibold! uppercase">
                LOGGED MEETINGS ({meetings.length})
              </h2>

              {meetings.length === 0 ? (
                <p className="rounded-2xl border border-[#e4cce7] bg-[#fffaff] p-5 text-sm text-[#3c2941]/70">
                  No meetings have been logged yet.
                </p>
              ) : (
                meetingGroups.map((group) => {
                  const first = group[0];

                  return (
                    <div
                      key={JSON.stringify([
                        first.mentorId,
                        first.pairMenteeId,
                      ])}
                      className="overflow-hidden rounded-2xl border border-[#e4cce7] bg-[#fffaff]"
                    >
                      <header className="space-y-1 border-b border-[#e4cce7] px-4 py-3 text-xs">
                        <p className="m-0! font-semibold text-[#73457d]">
                          MENTOR:{" "}
                          {nameFor(
                            first.mentorId,
                            first.mentorId
                              ? "Profile unavailable"
                              : "Not recorded"
                          )}
                        </p>

                        <p className="m-0! font-semibold text-[#73457d]">
                          MENTEE:{" "}
                          {nameFor(
                            first.pairMenteeId,
                            first.pairMenteeId
                              ? "Profile unavailable"
                              : "Not recorded for these meetings"
                          )}
                        </p>
                      </header>

                      <ul className="m-0! list-none divide-y divide-[#e4cce7] p-0!">
                        {group.map((meeting) => (
                          <li
                            key={meeting.id}
                            className="p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold">
                                DATE:{" "}
                                {meeting.date || "Not recorded"}
                              </span>

                              <span className="rounded bg-[#b8dedb] px-2 py-1 text-[10px] font-semibold">
                                {durationLabel(
                                  meeting.duration
                                )}
                              </span>
                            </div>

                            <p className="mt-2! whitespace-pre-wrap break-words text-xs text-[#3c2941]/80">
                              {meeting.notes ||
                                "No notes provided."}
                            </p>

                            {meeting.usesCurrentMatch && (
                              <p className="mt-2! text-[10px] text-[#3c2941]/65">
                                Pair shown from current matching.
                                This older log did not save its
                                mentee.
                              </p>
                            )}

                            {meeting.loggedBy && (
                              <p className="mt-2! text-[10px] text-[#3c2941]/65">
                                Logged by:{" "}
                                {nameFor(
                                  meeting.loggedBy,
                                  "Profile unavailable"
                                )}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}