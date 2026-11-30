import { useEffect, useState } from "react";
import { useParams, Link } from "react-router";
import { User, Check, Minus } from "lucide-react";
import { auth } from "../firebaseConfig";
import {
  subscribeMentorGoals,
  subscribeMentorMeetings,
} from "../GoalsData";
import type { Goal, Meeting } from "../GoalsData";
import {
  buildMatchingRows,
  formatMatchingDate,
} from "../MatchingData";
import { useMatchingProfiles } from "../hooks/useMatchingProfiles";

const MatchDetails = () => {
  const { id } = useParams();
  const { uid, profiles, loading, error } = useMatchingProfiles();

  const pair = buildMatchingRows(profiles).find(
    (row) => row.id === id && row.matched
  );

  const mentorId = pair?.mentor?.id ?? "";
  const menteeId = pair?.mentee?.id ?? "";

  const [history, setHistory] = useState<{
    key: string;
    goals: Goal[];
    meetings: Meeting[];
    goalsLoading: boolean;
    meetingsLoading: boolean;
    goalsError: string;
    meetingsError: string;
  }>({
    key: "",
    goals: [],
    meetings: [],
    goalsLoading: true,
    meetingsLoading: true,
    goalsError: "",
    meetingsError: "",
  });

  const historyKey = `${uid}:${mentorId}:${menteeId}`;

  useEffect(() => {
    let active = true;

    const isCurrent = () =>
      active && auth.currentUser?.uid === uid;

    const emptyHistory = {
      key: historyKey,
      goals: [],
      meetings: [],
      goalsLoading: true,
      meetingsLoading: true,
      goalsError: "",
      meetingsError: "",
    };

    if (!uid || !mentorId || !menteeId) {
      return () => {
        active = false;
      };
    }

    const stopGoals = subscribeMentorGoals(
      mentorId,
      (goals) => {
        if (!isCurrent()) return;

        setHistory((previous) => ({
          ...(previous.key === historyKey ? previous : emptyHistory),
          goals,
          goalsLoading: false,
          goalsError: "",
        }));
      },
      () => {
        if (!isCurrent()) return;

        setHistory((previous) => ({
          ...(previous.key === historyKey ? previous : emptyHistory),
          goals: [],
          goalsLoading: false,
          goalsError: "Unable to load this match's goals.",
        }));
      }
    );

    const stopMeetings = subscribeMentorMeetings(
      mentorId,
      (meetings) => {
        if (!isCurrent()) return;

        setHistory((previous) => ({
          ...(previous.key === historyKey ? previous : emptyHistory),
          meetings,
          meetingsLoading: false,
          meetingsError: "",
        }));
      },
      () => {
        if (!isCurrent()) return;

        setHistory((previous) => ({
          ...(previous.key === historyKey ? previous : emptyHistory),
          meetings: [],
          meetingsLoading: false,
          meetingsError: "Unable to load this match's meetings.",
        }));
      }
    );

    return () => {
      active = false;
      stopGoals();
      stopMeetings();
    };
  }, [historyKey, uid, mentorId, menteeId]);

  const currentHistory = history.key === historyKey;

  const matchGoals = currentHistory ? history.goals : [];
  const pastMeetings = currentHistory ? history.meetings : [];

  const goalsLoading = !currentHistory || history.goalsLoading;
  const meetingsLoading = !currentHistory || history.meetingsLoading;

  const goalsError = currentHistory ? history.goalsError : "";
  const meetingsError = currentHistory ? history.meetingsError : "";

  const completedCount = matchGoals.filter(
    (goal) => goal.completed
  ).length;

  const percent = matchGoals.length
    ? Math.round((completedCount / matchGoals.length) * 100)
    : 0;

  if (loading || error || !pair?.mentor || !pair.mentee) {
    return (
      <main className="min-h-screen bg-[#F2E3F3] p-8 font-sans">
        <Link
          to="/admin-matching"
          className="text-xs font-bold text-slate-600 hover:text-purple-900 underline"
        >
          ← BACK TO MATCHING
        </Link>

        <p
          role={error ? "alert" : "status"}
          className="mt-6 text-sm text-slate-800"
        >
          {loading
            ? "Loading match…"
            : error ||
              "Match not found. Return to matching and select a saved pair."}
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2E3F3] p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-wide">
            MATCH DETAILS
          </h1>

          <Link
            to="/admin-matching"
            className="text-xs font-bold text-slate-600 hover:text-purple-900 underline"
          >
            ← BACK TO MATCHING
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm mb-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex flex-col">
            <span className="text-[11px] font-bold text-slate-500 tracking-wider mb-3">
              MENTOR
            </span>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#64416B] text-white flex items-center justify-center">
                <User size={24} />
              </div>

              <div>
                <p className="text-lg font-extrabold text-slate-800 tracking-wide">
                  {pair.mentor.name}
                </p>

                <Link
                  to={`/admin/profiles/${encodeURIComponent(
                    pair.mentor.id
                  )}`}
                  className="text-[11px] font-bold text-slate-500 hover:text-purple-900 tracking-wider"
                >
                  VIEW PROFILE
                </Link>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col">
            <span className="text-[11px] font-bold text-slate-500 tracking-wider mb-3">
              MENTEE
            </span>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#64416B] text-white flex items-center justify-center">
                <User size={24} />
              </div>

              <div>
                <p className="text-lg font-extrabold text-slate-800 tracking-wide">
                  {pair.mentee.name}
                </p>

                <Link
                  to={`/admin/profiles/${encodeURIComponent(
                    pair.mentee.id
                  )}`}
                  className="text-[11px] font-bold text-slate-500 hover:text-purple-900 tracking-wider"
                >
                  VIEW PROFILE
                </Link>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 md:border-l border-purple-200 md:pl-8 flex flex-col justify-center gap-2 text-xs font-bold text-slate-700 tracking-wider">
            <p>
              MATCHED ON:{" "}
              {formatMatchingDate(
                pair.mentor.matchedAt ?? pair.mentee.matchedAt
              )}
            </p>

            <p>
              LAST MEETING:{" "}
              {meetingsLoading
                ? "Loading…"
                : meetingsError
                  ? "Unavailable"
                  : pastMeetings.length
                    ? formatMatchingDate(pastMeetings[0].date)
                    : "None logged"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-800 tracking-wide mb-4">
              PAST MEETINGS
            </h2>

            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="grid grid-cols-12 bg-[#EAD5EE]/50 px-6 py-3 text-[11px] font-bold text-slate-600 tracking-wider">
                <div className="col-span-3">DATE</div>
                <div className="col-span-3">DURATION</div>
                <div className="col-span-6">DISCUSSION</div>
              </div>

              <div className="divide-y divide-purple-100">
                {meetingsLoading && (
                  <p
                    role="status"
                    className="px-6 py-5 text-sm text-slate-600"
                  >
                    Loading meetings…
                  </p>
                )}

                {meetingsError && (
                  <p
                    role="alert"
                    className="px-6 py-5 text-sm text-red-700"
                  >
                    {meetingsError}
                  </p>
                )}

                {!meetingsLoading &&
                  !meetingsError &&
                  pastMeetings.length === 0 && (
                    <p className="px-6 py-5 text-sm text-slate-600">
                      No meetings logged yet.
                    </p>
                  )}

                {pastMeetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="grid grid-cols-12 px-6 py-5 text-xs items-start"
                  >
                    <div className="col-span-3 font-semibold text-slate-700">
                      {formatMatchingDate(meeting.date)}
                    </div>

                    <div className="col-span-3 font-semibold text-slate-700">
                      {meeting.duration}
                    </div>

                    <div className="col-span-6">
                      <p className="font-bold text-slate-800 tracking-wide mb-1">
                        MENTORING MEETING
                      </p>

                      <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                        {meeting.notes || "No notes recorded."}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-lg font-extrabold text-slate-800 tracking-wide mb-4">
              GOALS
            </h2>

            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 tracking-wider mb-3">
                <span>
                  {completedCount} OF {matchGoals.length} GOALS COMPLETED
                </span>
                <span>{percent}%</span>
              </div>

              <div className="w-full h-2 bg-[#EAD5EE] rounded-full overflow-hidden mb-6">
                <div
                  className="h-full bg-[#64416B] rounded-full"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="divide-y divide-purple-100">
                {goalsLoading && (
                  <p
                    role="status"
                    className="py-4 text-sm text-slate-600"
                  >
                    Loading goals…
                  </p>
                )}

                {goalsError && (
                  <p
                    role="alert"
                    className="py-4 text-sm text-red-700"
                  >
                    {goalsError}
                  </p>
                )}

                {!goalsLoading &&
                  !goalsError &&
                  matchGoals.length === 0 && (
                    <p className="py-4 text-sm text-slate-600">
                      No goals added yet.
                    </p>
                  )}

                {matchGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="py-4 first:pt-0 last:pb-0 flex items-start gap-4"
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        goal.completed
                          ? "bg-[#D5F0E3] text-emerald-700"
                          : "bg-[#EAD5EE] text-[#64416B]"
                      }`}
                    >
                      {goal.completed ? (
                        <Check size={14} />
                      ) : (
                        <Minus size={14} />
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-800 tracking-wide">
                        {goal.title}
                      </p>

                      <p className="text-[11px] font-semibold text-slate-400 mt-1">
                        {goal.completed ? "COMPLETED" : "IN PROGRESS"}
                        {goal.date
                          ? ` · DUE ${formatMatchingDate(goal.date)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatchDetails;