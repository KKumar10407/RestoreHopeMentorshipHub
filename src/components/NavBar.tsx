import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MdAccountCircle } from "react-icons/md";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import logo from "../assets/RestoreHopeLogo.png";

type Role = "mentor" | "mentee";

const NavBar = () => {
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setRole(null);
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const r = snap.data()?.role;
        setRole(r === "mentee" || r === "mentor" ? r : null);
      } catch (err) {
        console.error("Role loading failed:", err);
        setRole(null);
      }
    });
  }, []);

  const links = [
    { label: "HOME", to: "/" },
    role === "mentee"
      ? { label: "MY MENTOR", to: "/my-mentor" }
      : { label: "MY MENTEE", to: "/mentee" },
    { label: "GOALS", to: "/goals" },
    { label: "PROFILE", to: "/profile" },
  ];

  const welcome =
    role === "mentee" ? "MENTEE" : role === "mentor" ? "MENTOR" : "ADMIN";

  return (
    <nav className="relative flex h-20 items-center justify-between bg-[#B8DEDA] px-16 text-[#39263F]">
      <div className="flex items-center gap-4">
        <MdAccountCircle className="h-8 w-8" />
        <span className="text-base">WELCOME, {welcome}</span>
      </div>

      <img
        src={logo}
        className="absolute left-1/2 h-18 w-18 -translate-x-1/2 rounded-xl shadow-md"
      />

      <ul className="flex items-center gap-10 text-base">
        {links.map((l) => (
          <li key={l.label}>
            <Link to={l.to} className="hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default NavBar;