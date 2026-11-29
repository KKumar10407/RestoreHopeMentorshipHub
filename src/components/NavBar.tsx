import { Link } from "react-router";
import { MdAccountCircle } from "react-icons/md";
import logo from "../assets/RestoreHopeLogo.png";

const links = [
  { label: "HOME", to: "/" },
  { label: "MY MENTEE", to: "/mentee" },
  { label: "GOALS", to: "/goals" },
  { label: "PROFILE", to: "/profile" },
];

export default function NavBar() {
  return (
    <nav className="relative flex h-20 items-center justify-between bg-[#B8DEDA] px-16 text-[#39263F]">
      <div className="flex items-center gap-4">
        <MdAccountCircle
          className="h-8 w-8"
          aria-hidden="true"
        />

        <span className="text-base">
          WELCOME, MENTOR
        </span>
      </div>

      <img
        src={logo}
        alt="Restore Hope"
        className="absolute left-1/2 h-18 w-18 -translate-x-1/2 rounded-xl shadow-md"
      />

      <ul className="flex items-center gap-10 text-base">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              to={link.to}
              className="hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}