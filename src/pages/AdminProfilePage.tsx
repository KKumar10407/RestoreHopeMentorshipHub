import { Link, useParams } from "react-router";
import InfoCard from "../components/InfoCard";
import { buildMatchingRows } from "../MatchingData";
import { useMatchingProfiles } from "../hooks/useMatchingProfiles";
import { DAYS, SLOTS } from "../types";

export default function AdminProfilePage() {
  const { userId } = useParams();
  const { profiles, loading, error } = useMatchingProfiles();

  const profile = profiles.find((person) => person.id === userId);

  if (loading || error || !profile) {
    return (
      <main className="min-h-[calc(100svh-5rem)] bg-[#f1def1] p-6 text-left text-[#3c2941]">
        <Link to="/admin-matching" className="text-sm underline">
          ← Back to matching
        </Link>

        <p
          role={error ? "alert" : "status"}
          className="mt-6 text-sm"
        >
          {loading
            ? "Loading profile…"
            : error ||
              "This mentor or mentee profile could not be found."}
        </p>
      </main>
    );
  }

  const match = buildMatchingRows(profiles).find(
    (pair) =>
      pair.matched &&
      (pair.mentor?.id === profile.id ||
        pair.mentee?.id === profile.id)
  );

  const backTo = match
    ? `/match-details/${encodeURIComponent(match.id)}`
    : "/admin-matching";

  const partnerId =
    profile.role === "mentor"
      ? profile.menteeId
      : profile.mentorId;

  const partner = profiles.find(
    (person) =>
      person.id === partnerId && person.role !== profile.role
  );

  const pairedName = partnerId
    ? partner?.name || "Unavailable"
    : "Not yet paired";

  const selections = new Set(profile.availability);

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#f1def1] px-4 pb-8 pt-6 text-left text-[#3c2941] [&_h1]:text-[#3c2941]! [&_h2]:text-[#3c2941]! [&_h3]:text-[#3c2941]!">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={backTo} className="text-sm underline">
            {match ? "← Back to match" : "← Back to matching"}
          </Link>

          <span className="rounded-full bg-[#e2cbe7] px-3 py-1 text-xs font-semibold">
            Read only
          </span>
        </div>

        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e2cbe7] bg-[#fffaff] px-4 py-3 sm:gap-6 sm:px-5">
          <div
            className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#b8dedb] sm:h-28 sm:w-28"
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <circle
                cx="50"
                cy="32"
                r="18"
                fill="#6b3f73"
              />
              <path
                d="M14 92c4-24 20-34 36-34s32 10 36 34z"
                fill="#6b3f73"
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-semibold uppercase">
              {profile.role} profile
            </p>

            <h1 className="m-0 break-words text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
              {profile.name}
            </h1>

            <p className="mt-2 break-words text-sm">
              {profile.email}
            </p>

            <p className="mt-1 text-sm">
              Paired {profile.role === "mentor" ? "mentee" : "mentor"}:{" "}
              {pairedName}
            </p>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <InfoCard
            title="Personal details"
            isEditing={false}
            rows={[
              {
                label: "Currently lives in",
                value: profile.location || "Not provided",
                onChange: () => undefined,
              },
              {
                label: "Favorite color",
                value: profile.favoriteColor || "Not provided",
                onChange: () => undefined,
              },
              {
                label: "3 words to describe their personality",
                value: profile.personality || "Not provided",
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
                value: profile.interest || "Not provided",
                onChange: () => undefined,
              },
              {
                label: "Goals to work on",
                value: profile.goals || "Not provided",
                onChange: () => undefined,
              },
              {
                label: "Hobbies",
                value: profile.hobbies || "Not provided",
                onChange: () => undefined,
              },
            ]}
          />
        </div>

        <section
          aria-labelledby="profile-availability-heading"
          className="rounded-2xl border border-[#e2cbe7] bg-[#fffaff] p-4 sm:p-6"
        >
          <h2
            id="profile-availability-heading"
            className="mb-4 text-xl font-semibold"
          >
            Availability
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-center text-sm">
              <caption className="sr-only">
                {profile.name}'s saved availability
              </caption>

              <thead>
                <tr className="border-b border-[#e2cbe7]">
                  <th scope="col" className="p-3 text-left">
                    Day
                  </th>

                  {SLOTS.map((slot) => (
                    <th
                      key={slot.key}
                      scope="col"
                      className="p-3"
                    >
                      <span className="block font-semibold">
                        {slot.label}
                      </span>
                      <span className="block text-xs font-normal">
                        {slot.hours}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {DAYS.map((day) => (
                  <tr
                    key={day}
                    className="border-b border-[#e2cbe7] last:border-0"
                  >
                    <th
                      scope="row"
                      className="p-3 text-left font-medium"
                    >
                      {day}
                    </th>

                    {SLOTS.map((slot) => {
                      const available = selections.has(
                        `${day}-${slot.label}`
                      );

                      return (
                        <td key={slot.key} className="p-3">
                          <span
                            className={
                              available
                                ? "font-semibold text-[#3c2941]"
                                : "text-slate-400"
                            }
                          >
                            <span aria-hidden="true">
                              {available ? "✓" : "—"}
                            </span>
                            <span className="sr-only">
                              {available ? "Available" : "Unavailable"}
                            </span>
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