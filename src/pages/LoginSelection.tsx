import { Link } from "react-router";
import { FaUser } from "react-icons/fa6";
import logo from "../assets/RestoreHopeLogo.png";

const roles = ["ADMIN", "MENTOR", "MENTEE"];

export default function LoginSelection() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f1def1] px-6 py-10 text-[#3c2941] [color-scheme:light]">
      <div className="w-full max-w-3xl text-center">
        <img
          src={logo}
          alt="Restore Hope"
          className="mx-auto h-20 w-20 rounded-xl shadow-md"
        />

        <h1 className="mt-3 text-3xl font-semibold">
          LOG IN
        </h1>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {roles.map((role) => (
            <Link
              key={role}
              to="/login/form"
              aria-label={`Continue to ${role.toLowerCase()} login`}
              className="flex min-h-60 flex-col items-center justify-center gap-7 rounded-xl border border-[#e5d0e7] bg-[#fffaff] p-8 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73457d]"
            >
              <FaUser
                className="h-24 w-24 text-[#6b4075]"
                aria-hidden="true"
              />

              <span className="text-lg font-medium">
                {role}
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-xs uppercase">
          Not a part of the program yet?{" "}
          <Link to="/signup" className="font-semibold underline">
            Register now!
          </Link>
        </p>
      </div>
    </main>
  );
}