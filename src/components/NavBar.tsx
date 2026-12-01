import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import { MdAccountCircle } from "react-icons/md";
import { auth, db } from "../firebaseConfig";
import logo from "../assets/RestoreHopeLogo.png";

type NavRole = "mentor" | "mentee" | "admin";

type NavItem = {
  label: string;
  to?: string;
};

type MenuState =
  | { status: "loading" }
  | { status: "ready"; role: NavRole }
  | { status: "error" };

const NAV_LINKS: Record<NavRole, NavItem[]> = {
  mentor: [
    { label: "HOME", to: "/mentor-dashboard" },
    { label: "MY MENTEE", to: "/my-mentee" },
    { label: "GOALS", to: "/goals" },
    { label: "PROFILE", to: "/profile" },
  ],
  mentee: [
    { label: "HOME", to: "/mentee-dashboard" },
    { label: "MY MENTOR", to: "/my-mentor" },
    { label: "GOALS", to: "/goals" },
    { label: "PROFILE", to: "/profile" },
  ],
  admin: [
   { label: "HOME", to: "/home" },         
    { label: "MENTORS", to: "/mentors" },  // Points to AdminMentors page
    { label: "MENTEES", to: "/mentees" },  // Points to AdminMentees page
    { label: "MATCHING", to: "/matching" },
  ],
};

export default function NavBar() {
  const navigate = useNavigate();
  const [menu, setMenu] = useState<MenuState>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const mounted = useRef(false);
  const logoutInProgress = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;

    async function loadRole(userId: string, requestId: number) {
      try {
        const profile = await getDocFromServer(
          doc(db, "users", userId)
        );

        // Ignore results for an old account or request.
        if (
          !active ||
          requestId !== requestNumber ||
          auth.currentUser?.uid !== userId
        ) {
          return;
        }

        if (!profile.exists()) {
          setMenu({ status: "error" });
          return;
        }

        const savedRole: unknown = profile.data().role;

        if (
          savedRole !== "mentor" &&
          savedRole !== "mentee" &&
          savedRole !== "admin"
        ) {
          setMenu({ status: "error" });
          return;
        }

        setMenu({ status: "ready", role: savedRole });
      } catch (cause) {
        if (
          !active ||
          requestId !== requestNumber ||
          auth.currentUser?.uid !== userId
        ) {
          return;
        }

        console.error("Navigation role lookup failed:", cause);
        setMenu({ status: "error" });
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!active) {
        return;
      }

      const requestId = ++requestNumber;
      setMenu({ status: "loading" });

      if (!user) {
        setMenu({ status: "error" });
        return;
      }

      void loadRole(user.uid, requestId);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [retry]);

  async function handleLogout() {
    if (!mounted.current || logoutInProgress.current) {
      return;
    }

    logoutInProgress.current = true;
    setSigningOut(true);
    setLogoutError("");

    try {
      await signOut(auth);

      // ProtectedRoute may already have redirected after sign-out.
      if (!auth.currentUser) {
        void navigate("/login", { replace: true });
      }
    } catch (cause) {
      console.error("Logout failed:", cause);

      if (mounted.current) {
        setLogoutError("Unable to log out. Please try again.");
      }
    } finally {
      logoutInProgress.current = false;

      if (mounted.current) {
        setSigningOut(false);
      }
    }
  }

  const role = menu.status === "ready" ? menu.role : null;
  const links = role ? NAV_LINKS[role] : [];

  const greeting = role
    ? `WELCOME, ${role.toUpperCase()}`
    : menu.status === "loading"
      ? "CHECKING ACCOUNT..."
      : "ACCOUNT";

  return (
    <nav
      aria-label="Main navigation"
      className="grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 bg-[#B8DEDA] px-4 py-3 text-[#39263F] sm:px-6 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:px-8"
    >
      {/* Account controls, including connected sign-in methods. */}
      <Link
        to="/login/form"
        aria-label={
          role
            ? `Open ${role} account controls`
            : "Open account controls"
        }
        className="flex min-w-0 items-center gap-3 justify-self-start hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <MdAccountCircle
          className="h-8 w-8 shrink-0"
          aria-hidden="true"
        />

        <span className="text-sm sm:text-base">
          {greeting}
        </span>
      </Link>

      <img
        src={logo}
        alt="Restore Hope"
        className="h-14 w-14 rounded-xl object-contain shadow-md xl:h-18 xl:w-18"
      />

      <ul
        aria-busy={menu.status === "loading"}
        className="col-span-2 flex min-w-0 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm xl:col-span-1 xl:justify-end 2xl:text-base"
      >
        {menu.status === "error" ? (
          <li>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => {
                setMenu({ status: "loading" });
                setRetry((previous) => previous + 1);
              }}
              className="min-h-11 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              Retry menu
            </button>
          </li>
        ) : (
          links.map((link) => (
            <li key={link.label} className="whitespace-nowrap">
              {link.to ? (
                <Link
                  to={link.to}
                  className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {link.label}
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title="This page is not available yet"
                  className="min-h-11 cursor-not-allowed opacity-50"
                >
                  {link.label}
                </button>
              )}
            </li>
          ))
        )}

        {/* Available for every role, including when the menu cannot load. */}
        <li>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            aria-busy={signingOut}
            aria-describedby={
              logoutError ? "navbar-logout-error" : undefined
            }
            className="min-h-11 whitespace-nowrap rounded-md border border-[#39263F]/30 px-3 py-2 font-medium hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? "LOGGING OUT..." : "LOG OUT"}
          </button>
        </li>
      </ul>

      {logoutError && (
        <p
          id="navbar-logout-error"
          role="alert"
          className="col-span-full m-0! text-center text-sm text-red-800"
        >
          {logoutError}
        </p>
      )}
    </nav>
  );
}