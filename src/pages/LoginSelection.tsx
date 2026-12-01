import { Link } from "react-router";
import { FaUser } from "react-icons/fa6";
import logo from "../assets/RestoreHopeLogo.png";

const roles = ["ADMIN", "MENTOR", "MENTEE"];

export default function LoginSelection() {
  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-[#f1def1] px-5 py-6 text-[#3c2941] [color-scheme:light] sm:px-6 sm:py-10">
      <div className="w-full max-w-3xl text-center">
        <img
          src={logo}
          alt="Restore Hope"
          className="mx-auto h-16 w-16 rounded-xl shadow-md sm:h-20 sm:w-20"
        />

        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          LOG IN
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-5">
          {roles.map((role) => (
            <Link
              key={role}
              to="/login/form"
              aria-label={`Continue to ${role.toLowerCase()} login`}
              className="flex min-h-20 items-center justify-start gap-5 rounded-xl border border-[#e5d0e7] bg-[#fffaff] px-6 py-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73457d] sm:min-h-60 sm:flex-col sm:justify-center sm:gap-7 sm:p-8"
            >
              <FaUser
                className="h-10 w-10 shrink-0 text-[#6b4075] sm:h-24 sm:w-24"
                aria-hidden="true"
              />

              <span className="text-base font-medium sm:text-lg">
                {role}
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-6 text-xs uppercase leading-5 sm:mt-8">
          Not a part of the program yet?{" "}
          <Link
            to="/signup"
            className="font-semibold underline"
          >
            Register now!
          </Link>
        </p>
      </div>
    </main>
  );
}