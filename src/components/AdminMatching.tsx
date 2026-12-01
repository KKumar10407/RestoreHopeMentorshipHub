import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Search, ListFilter } from "lucide-react";
import { auth } from "../firebaseConfig";
import {
  createMatch,
  formatAvailability,
  hasAssignment,
  profileOption,
  resolveProfile,
} from "../MatchingData";
import type { MatchingRow } from "../MatchingData";
import {
  buildSharedRows,
  filterSharedRows,
  getSharedInterestOptions,
  getSharedAvailabilityOptions,
} from "../MatchingFilters";
import { useMatchingProfiles } from "../hooks/useMatchingProfiles";

const AdminMatching = () => {
  const navigate = useNavigate();

  const {
    uid,
    profiles,
    loading,
    error: loadError,
  } = useMatchingProfiles();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMatchedOnly, setFilterMatchedOnly] = useState(false);
  const [interestFilter, setInterestFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [sharedInterestsOnly, setSharedInterestsOnly] = useState(false);
  const [sharedAvailabilityOnly, setSharedAvailabilityOnly] =
    useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const [filterPosition, setFilterPosition] = useState({
    left: 0,
    top: 0,
    maxHeight: 320,
  });

  const filterRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!filterOpen) return;

    const outsideClick = (event: PointerEvent) => {
      if (
        !filterRef.current?.contains(event.target as Node)
      ) {
        setFilterOpen(false);
      }
    };

    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFilterOpen(false);

        filterRef.current
          ?.querySelector<HTMLButtonElement>("button")
          ?.focus();
      }
    };

    const close = () => setFilterOpen(false);

    filterRef.current
      ?.querySelector<HTMLInputElement>(
        'input[type="checkbox"]'
      )
      ?.focus();

    document.addEventListener("pointerdown", outsideClick);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", close);

    return () => {
      document.removeEventListener("pointerdown", outsideClick);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", close);
    };
  }, [filterOpen]);

  const handleManualMatch = async () => {
    if (savingLock.current || loading || loadError) return;

    const requestId = session.current;
    const isCurrent = () =>
      requestId === session.current &&
      auth.currentUser?.uid === uid;

    savingLock.current = true;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const mentor = resolveProfile(
        mentorInput,
        "mentor",
        profiles
      );

      const mentee = resolveProfile(
        menteeInput,
        "mentee",
        profiles
      );

      await createMatch(mentor.id, mentee.id);

      if (!isCurrent()) return;

      setMentorInput("");
      setMenteeInput("");

      setMessage(
        `${mentor.name} and ${mentee.name} are now matched.`
      );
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
    if (saving || loading || loadError) return;

    if (pair.mentor) {
      setMentorInput(profileOption(pair.mentor));
    }

    if (pair.mentee) {
      setMenteeInput(profileOption(pair.mentee));
    }

    setError("");

    setMessage(
      pair.mentor && pair.mentee
        ? "Both accounts selected. Select MATCH! to save this pairing."
        : "Choose the other account above, then select MATCH! to save the pairing."
    );
  };

  const comparisonRows = useMemo(
    () => buildSharedRows(profiles, true),
    [profiles]
  );

  const defaultRows = useMemo(
    () => buildSharedRows(profiles),
    [profiles]
  );

  const interestOptions = useMemo(
    () => getSharedInterestOptions(comparisonRows),
    [comparisonRows]
  );

  const availabilityOptions = useMemo(
    () => getSharedAvailabilityOptions(comparisonRows),
    [comparisonRows]
  );

  const compareProfiles =
    sharedInterestsOnly ||
    sharedAvailabilityOnly ||
    interestFilter !== "all" ||
    availabilityFilter !== "all";

  const interestActive =
    sharedInterestsOnly || interestFilter !== "all";

  const availabilityActive =
    sharedAvailabilityOnly || availabilityFilter !== "all";

  const activeFilterCount =
    Number(interestActive) +
    Number(availabilityActive) +
    Number(filterMatchedOnly);

  const filtersActive = activeFilterCount > 0;

  const filterSummary = [
    interestActive
      ? interestFilter === "all"
        ? "Shared interests"
        : `Shared interest: ${interestFilter}`
      : "",
    availabilityActive
      ? availabilityFilter === "all"
        ? "Shared availability"
        : `Shared availability: ${formatAvailability([
            availabilityFilter,
          ])}`
      : "",
    filterMatchedOnly ? "Matched only" : "",
  ]
    .filter(Boolean)
    .join("; ");

  const rows = compareProfiles ? comparisonRows : defaultRows;

  const filteredPairings = useMemo(
    () =>
      filterSharedRows(
        rows,
        searchQuery,
        filterMatchedOnly,
        interestFilter,
        availabilityFilter,
        sharedInterestsOnly,
        sharedAvailabilityOnly
      ),
    [
      rows,
      searchQuery,
      filterMatchedOnly,
      interestFilter,
      availabilityFilter,
      sharedInterestsOnly,
      sharedAvailabilityOnly,
    ]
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

          <div ref={filterRef} className="relative">
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-controls="matching-filter-options"
              aria-label={
                filtersActive
                  ? `Filter: ${activeFilterCount} active. ${filterSummary}`
                  : "Filter matches"
              }
              title={filterSummary || "Filter matches"}
              onClick={(event) => {
                if (filterOpen) {
                  setFilterOpen(false);
                  return;
                }

                const bounds =
                  event.currentTarget.getBoundingClientRect();

                const top = Math.min(
                  bounds.bottom + 8,
                  Math.max(16, window.innerHeight - 320)
                );

                setFilterPosition({
                  left: Math.max(
                    16,
                    Math.min(
                      bounds.left,
                      window.innerWidth - 272
                    )
                  ),
                  top,
                  maxHeight: Math.max(
                    0,
                    window.innerHeight - top - 16
                  ),
                });

                setFilterOpen(true);
              }}
              className={`flex items-center gap-2 border border-slate-500 px-4 py-2 text-xs font-semibold tracking-wider transition-colors ${
                filtersActive
                  ? "bg-purple-900 text-white border-purple-900"
                  : "text-slate-800 hover:bg-white/40"
              }`}
            >
              <ListFilter size={16} />
              FILTER

              {filtersActive && (
                <span
                  aria-hidden="true"
                  className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] leading-none"
                >
                  {activeFilterCount}
                </span>
              )}
            </button>

            {filterOpen && (
              <div
                id="matching-filter-options"
                role="group"
                aria-label="Matching filters"
                style={filterPosition}
                className="fixed z-30 w-64 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto rounded-lg border border-slate-300 bg-white p-4 text-xs font-semibold text-slate-800 shadow-lg"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                  <span>Filters</span>

                  <button
                    type="button"
                    disabled={!filtersActive}
                    onClick={() => {
                      setSharedInterestsOnly(false);
                      setSharedAvailabilityOnly(false);
                      setInterestFilter("all");
                      setAvailabilityFilter("all");
                      setFilterMatchedOnly(false);
                      setFilterOpen(false);

                      filterRef.current
                        ?.querySelector<HTMLButtonElement>("button")
                        ?.focus();
                    }}
                    className="text-xs font-semibold text-purple-900 underline disabled:cursor-default disabled:opacity-40"
                  >
                    Clear all
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={interestActive}
                      onChange={(event) => {
                        setSharedInterestsOnly(
                          event.target.checked
                        );

                        if (!event.target.checked) {
                          setInterestFilter("all");
                        }
                      }}
                      className="h-4 w-4 accent-purple-900"
                    />
                    Shared interests
                  </label>

                  {interestActive && (
                    <select
                      value={interestFilter}
                      onChange={(event) =>
                        setInterestFilter(event.target.value)
                      }
                      aria-label="Filter by shared interest"
                      className="w-full min-w-0 rounded border border-slate-300 bg-white px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                    >
                      <option value="all">
                        Any shared interest
                      </option>

                      {interestOptions.map((interest) => (
                        <option key={interest} value={interest}>
                          {interest}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={availabilityActive}
                      onChange={(event) => {
                        setSharedAvailabilityOnly(
                          event.target.checked
                        );

                        if (!event.target.checked) {
                          setAvailabilityFilter("all");
                        }
                      }}
                      className="h-4 w-4 accent-purple-900"
                    />
                    Shared availability
                  </label>

                  {availabilityActive && (
                    <select
                      value={availabilityFilter}
                      onChange={(event) =>
                        setAvailabilityFilter(
                          event.target.value
                        )
                      }
                      aria-label="Filter by shared availability"
                      className="w-full min-w-0 rounded border border-slate-300 bg-white px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                    >
                      <option value="all">
                        Any shared time
                      </option>

                      {availabilityOptions.map((slot) => (
                        <option key={slot} value={slot}>
                          {formatAvailability([slot])}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={filterMatchedOnly}
                    onChange={(event) =>
                      setFilterMatchedOnly(
                        event.target.checked
                      )
                    }
                    className="h-4 w-4 accent-purple-900"
                  />
                  Matched only
                </label>
              </div>
            )}
          </div>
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
                profile.role === "mentor" &&
                !hasAssignment(profile)
            )
            .map((profile) => (
              <option
                key={profile.id}
                value={profileOption(profile)}
              />
            ))}
        </datalist>

        <datalist id="matching-mentee-options">
          {profiles
            .filter(
              (profile) =>
                profile.role === "mentee" &&
                !hasAssignment(profile)
            )
            .map((profile) => (
              <option
                key={profile.id}
                value={profileOption(profile)}
              />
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

                    <td className="py-3.5 px-5">
                      {pair.interests}
                    </td>

                    <td className="py-3.5 px-5">
                      {pair.availability}
                    </td>

                    <td className="py-3.5 px-5 text-center">
                      <span
                        className={`inline-block px-4 py-1 rounded-full text-[11px] font-bold tracking-wider ${
                          pair.matched
                            ? "bg-[#D5F0E3] text-slate-800"
                            : "bg-[#EAD5EE] text-slate-700"
                        }`}
                      >
                        {pair.matched ? "YES" : "NO"}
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
                            saving ||
                            loading ||
                            Boolean(loadError)
                          }
                          onClick={() => selectProfile(pair)}
                          className="border border-slate-300 hover:border-slate-500 bg-white text-slate-700 text-[11px] font-bold tracking-wider px-4 py-1.5 rounded transition-colors"
                        >
                          {pair.mentor && pair.mentee
                            ? "SELECT PAIRING"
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