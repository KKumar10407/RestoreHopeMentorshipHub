import { Link } from "react-router";
import { useMatchingProfiles } from "../hooks/useMatchingProfiles";

export default function AdminMentees() {
  const { profiles, loading, error } = useMatchingProfiles();
  const mentees = profiles.filter((person) => person.role === "mentee");

  return (
    <main className="min-h-screen bg-[#F2E3F3] p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-extrabold text-center text-slate-800 tracking-wider mb-6">
          MENTEES
        </h1>

        {loading && <p className="text-sm text-slate-700">Loading mentees…</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}

        {!loading && !error && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-purple-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#b8dedb] text-xs font-bold text-slate-800 tracking-wider">
                  <th className="py-3.5 px-6">NAME</th>
                  <th className="py-3.5 px-6 text-right">PROFILE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                {mentees.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-6 px-6 text-center text-slate-400">
                      No mentees registered yet.
                    </td>
                  </tr>
                ) : (
                  mentees.map((mentee) => (
                    <tr key={mentee.id} className="hover:bg-slate-50">
                      <td className="py-4 px-6">{mentee.name}</td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          to={`/admin/profiles/${encodeURIComponent(mentee.id)}`}
                          className="font-bold text-slate-600 hover:text-purple-900 underline tracking-wider"
                        >
                          VIEW PROFILE
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}