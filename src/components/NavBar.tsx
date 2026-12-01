import { useEffect, useState } from "react";
import { Link } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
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
    { label: "MY MENTEE" },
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
  const [menu, setMenu] = useState<MenuState>({
    status: "loading",
  });

  const [retry, setRetry] = useState(0);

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

        setMenu({
          status: "ready",
          role: savedRole,
        });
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
      className="relative flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-3 bg-[#B8DEDA] px-4 py-3 text-[#39263F] lg:h-20 lg:flex-nowrap lg:px-16 lg:py-0"
    >
      {/* Account controls and logout */}
      <Link
        to="/login/form"
        aria-label={
          role
            ? `Open ${role} account controls`
            : "Open account controls"
        }
        className="flex items-center gap-3 hover:underline lg:gap-4"
      >
        <MdAccountCircle
          className="h-8 w-8 shrink-0"
          aria-hidden="true"
        />

        <span className="whitespace-nowrap text-sm lg:text-base">
          {greeting}
        </span>
      </Link>

      {/* Restore Hope logo */}
      <img
        src={logo}
        alt="Restore Hope"
        className="h-14 w-14 rounded-xl shadow-md lg:absolute lg:left-1/2 lg:h-18 lg:w-18 lg:-translate-x-1/2"
      />

      {/* Role-specific navigation */}
      <ul
        aria-busy={menu.status === "loading"}
        className="flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm lg:w-auto lg:justify-start lg:gap-10 lg:text-base"
      >
        {menu.status === "error" ? (
          <li>
            <button
              type="button"
              onClick={() => {
                setMenu({ status: "loading" });
                setRetry((previous) => previous + 1);
              }}
              className="hover:underline"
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
                  className="hover:underline"
                >
                  {link.label}
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title="This page is not available yet"
                  className="cursor-not-allowed opacity-50"
                >
                  {link.label}
                </button>
              )}
            </li>
          ))
        )}
      </ul>
    </nav>
  );
}
