import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Search, ListFilter } from "lucide-react";
import { auth } from "../firebaseConfig";
import {
  buildMatchingRows,
  createMatch,
  filterMatchingRows,
  formatAvailability,
  getAvailabilityOptions,
  getInterestOptions,
  hasAssignment,
  profileOption,
  resolveProfile,
} from "../MatchingData";
import type { MatchingRow } from "../MatchingData";
import { useMatchingProfiles } from "../hooks/useMatchingProfiles";

const AdminMatching = () => {
  const navigate = useNavigate();
  const { uid, profiles, loading, error: loadError } = useMatchingProfiles();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMatchedOnly, setFilterMatchedOnly] = useState(false);
  const [interestFilter, setInterestFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  const emptyForm = {
    uid,
    mentorInput: "",
    menteeInput: "",
    saving: false,
    error: "",
    message: "",
  };

  const [form, setForm] = useState(emptyForm);

  const { mentorInput, menteeInput, saving, error, message } =
    form.uid === uid ? form : emptyForm;

  function updateForm(changes: Partial<typeof form>) {
    setForm((previous) => ({
      ...(previous.uid === uid ? previous : emptyForm),
      ...changes,
      uid,
    }));
  }

  const setMentorInput = (mentorInput: string) =>
    updateForm({ mentorInput });

  const setMenteeInput = (menteeInput: string) =>
    updateForm({ menteeInput });

  const setSaving = (saving: boolean) => updateForm({ saving });
  const setError = (error: string) => updateForm({ error });
  const setMessage = (message: string) => updateForm({ message });

  const savingLock = useRef(false);
  const session = useRef(0);

  useEffect(() => {
    const currentSession = session.current + 1;
    session.current = currentSession;

    return () => {
      session.current = currentSession + 1;
    };
  }, [uid]);

  const handleManualMatch = async () => {
    if (savingLock.current || loading || loadError) return;

    const requestId = session.current;
    const isCurrent = () =>
      requestId === session.current && auth.currentUser?.uid === uid;

    savingLock.current = true;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const mentor = resolveProfile(mentorInput, "mentor", profiles);
      const mentee = resolveProfile(menteeInput, "mentee", profiles);

      await createMatch(mentor.id, mentee.id);

      if (!isCurrent()) return;

      setMentorInput("");
      setMenteeInput("");
      setMessage(`${mentor.name} and ${mentee.name} are now matched.`);
    } catch (cause) {
      if (!isCurrent()) return;

      console.error("Saving match failed:", cause);

      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save the match. Please try again."
      );
    } finally {
      savingLock.current = false;

      if (isCurrent()) setSaving(false);
    }
  };

  const selectProfile = (pair: MatchingRow) => {
    if (pair.needsReview || saving) return;

    if (pair.mentor) setMentorInput(profileOption(pair.mentor));
    if (pair.mentee) setMenteeInput(profileOption(pair.mentee));

    setError("");
    setMessage(
      "Choose the other account above, then select MATCH! to save the pairing."
    );
  };

  const interestOptions = getInterestOptions(profiles);
  const availabilityOptions = getAvailabilityOptions(profiles);

  const filteredPairings = filterMatchingRows(
    buildMatchingRows(profiles),
    searchQuery,
    filterMatchedOnly,
    interestFilter,
    availabilityFilter
  );

  return (
    <div className="min-h-screen bg-[#F2E3F3] p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        {loading && (
          <p role="status" className="mb-4 text-sm text-slate-700">
            Loading registered profiles…
          </p>
        )}

        {(loadError || error) && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {loadError || error}
          </p>
        )}

        {message && (
          <p role="status" className="mb-4 text-sm text-slate-700">
            {message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 mb-8">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600"
            />

            <input
              type="text"
              placeholder="SEARCH ALL PROFILES"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border border-slate-500 pl-10 pr-4 py-2 text-xs font-semibold tracking-wider text-slate-800 placeholder:text-slate-600 focus:outline-none focus:border-purple-900"
            />
          </div>

          <button
            onClick={() => setFilterMatchedOnly(!filterMatchedOnly)}
            className={`flex items-center gap-2 border border-slate-500 px-4 py-2 text-xs font-semibold tracking-wider transition-colors ${
              filterMatchedOnly
                ? "bg-purple-900 text-white border-purple-900"
                : "text-slate-800 hover:bg-white/40"
            }`}
          >
            <ListFilter size={16} />
            FILTER
          </button>

          <select
            value={interestFilter}
            onChange={(e) => setInterestFilter(e.target.value)}
            aria-label="Filter by interest"
            className="bg-transparent border border-slate-500 px-3 py-2 text-xs font-semibold tracking-wider text-slate-800 focus:outline-none focus:border-purple-900"
          >
            <option value="all">ALL INTERESTS</option>
            {interestOptions.map((interest) => (
              <option key={interest} value={interest}>
                {interest}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
            className="bg-transparent border border-slate-500 px-3 py-2 text-xs font-semibold tracking-wider text-slate-800 focus:outline-none focus:border-purple-900"
          >
            <option value="all">ALL AVAILABILITY</option>
            {availabilityOptions.map((slot) => (
              <option key={slot} value={slot}>
                {formatAvailability([slot])}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end mb-10">
          <div className="md:col-span-4">
            <label
              htmlFor="matching-mentor"
              className="block text-xs font-bold text-slate-700 tracking-wider mb-2"
            >
              ENTER MENTOR NAME...
            </label>

            <input
              type="text"
              id="matching-mentor"
              list="matching-mentor-options"
              autoComplete="off"
              disabled={saving || loading || Boolean(loadError)}
              value={mentorInput}
              onChange={(e) => setMentorInput(e.target.value)}
              className="w-full bg-white rounded-md px-4 py-3 text-sm font-medium text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="matching-mentee"
              className="block text-xs font-bold text-slate-700 tracking-wider mb-2"
            >
              ENTER MENTEE NAME...
            </label>

            <input
              type="text"
              id="matching-mentee"
              list="matching-mentee-options"
              autoComplete="off"
              disabled={saving || loading || Boolean(loadError)}
              value={menteeInput}
              onChange={(e) => setMenteeInput(e.target.value)}
              className="w-full bg-white rounded-md px-4 py-3 text-sm font-medium text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>

          <div className="md:col-span-4">
            <button
              type="button"
              disabled={saving || loading || Boolean(loadError)}
              aria-busy={saving}
              onClick={() => {
                void handleManualMatch();
              }}
              className="w-full bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-sm tracking-wider py-3 px-6 rounded-md shadow-sm transition-colors"
            >
              {saving ? "SAVING…" : "MATCH!"}
            </button>
          </div>
        </div>

        <datalist id="matching-mentor-options">
          {profiles
            .filter(
              (profile) =>
                profile.role === "mentor" && !hasAssignment(profile)
            )
            .map((profile) => (
              <option key={profile.id} value={profileOption(profile)} />
            ))}
        </datalist>

        <datalist id="matching-mentee-options">
          {profiles
            .filter(
              (profile) =>
                profile.role === "mentee" && !hasAssignment(profile)
            )
            .map((profile) => (
              <option key={profile.id} value={profileOption(profile)} />
            ))}
        </datalist>

        <h2 className="text-lg font-extrabold text-slate-800 tracking-wide mb-4">
          MENTOR & MENTEE PAIRINGS
        </h2>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-purple-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EAD5EE]/60 border-b border-purple-200 text-[11px] font-bold text-slate-700 tracking-wider">
                  <th className="py-3.5 px-5">MENTOR</th>
                  <th className="py-3.5 px-5">MENTEE</th>
                  <th className="py-3.5 px-5">SHARED INTERESTS</th>
                  <th className="py-3.5 px-5">SHARED AVAILABILITY</th>
                  <th className="py-3.5 px-5 text-center">MATCHED?</th>
                  <th className="py-3.5 px-5 text-center">ACTION</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                {!loading &&
                  !loadError &&
                  filteredPairings.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-6 text-center text-slate-500"
                      >
                        {profiles.length === 0
                          ? "No registered mentor or mentee profiles yet."
                          : "No profiles match this search or filter."}
                      </td>
                    </tr>
                  )}

                {filteredPairings.map((pair) => (
                  <tr
                    key={pair.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      {pair.mentor?.name || "—"}
                    </td>
                    <td className="py-3.5 px-5">
                      {pair.mentee?.name || "—"}
                    </td>
                    <td className="py-3.5 px-5">{pair.interests}</td>
                    <td className="py-3.5 px-5">{pair.availability}</td>

                    <td className="py-3.5 px-5 text-center">
                      <span
                        className={`inline-block px-4 py-1 rounded-full text-[11px] font-bold tracking-wider ${
                          pair.matched
                            ? "bg-[#D5F0E3] text-slate-800"
                            : "bg-[#EAD5EE] text-slate-700"
                        }`}
                      >
                        {pair.needsReview
                          ? "REVIEW"
                          : pair.matched
                            ? "YES"
                            : "NO"}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-center">
                      {pair.matched ? (
                        <button
                          onClick={() =>
                            navigate(
                              `/match-details/${encodeURIComponent(pair.id)}`
                            )
                          }
                          className="border border-slate-300 hover:border-slate-500 bg-white text-slate-700 text-[11px] font-bold tracking-wider px-4 py-1.5 rounded transition-colors"
                        >
                          VIEW MATCH
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            pair.needsReview ||
                            saving ||
                            loading ||
                            Boolean(loadError)
                          }
                          onClick={() => selectProfile(pair)}
                          className="border border-slate-300 hover:border-slate-500 bg-white text-slate-700 text-[11px] font-bold tracking-wider px-4 py-1.5 rounded transition-colors"
                        >
                          {pair.needsReview
                            ? "CHECK PAIRING"
                            : pair.mentor
                              ? "SELECT MENTOR"
                              : "SELECT MENTEE"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminMatching;
