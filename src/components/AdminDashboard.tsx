import { useEffect, useState } from "react";
import { Link } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { User } from "lucide-react";
import { auth, db } from "../firebaseConfig";

export default function AdminDashboard() {
  const [adminName, setAdminName] = useState("LOADING...");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) return;

      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const data = snap.data();
          const fullName =
            data.name ||
            `${data.firstName ?? ""} ${data.lastName ?? ""}`.trim() ||
            user.displayName ||
            user.email ||
            "ADMIN";
          setAdminName(fullName.toUpperCase());
        } else {
          setAdminName((user.displayName || user.email || "ADMIN").toUpperCase());
        }
      } catch (err) {
        console.error("Error fetching admin name:", err);
        setAdminName((user.displayName || "ADMIN").toUpperCase());
      }
    });

    return unsubscribe;
  }, []);

  return (
    <div className="min-h-screen bg-[#F2E3F3] p-8 font-sans text-slate-800">
      <div className="max-w-4xl mx-auto">
        
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-8 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-[#64416B] text-white flex items-center justify-center shrink-0">
            <User size={32} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 tracking-widest block mb-1">
              ADMIN DASHBOARD
            </span>
            <h1 className="text-xl font-extrabold text-slate-800 tracking-wide">
              {adminName}
            </h1>
          </div>
        </div>

        
        <div className="flex flex-col gap-4">
          <Link
            to="/mentors"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              01
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              VIEW MENTORS
            </span>
          </Link>

          <Link
            to="/mentees"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              02
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              VIEW MENTEES
            </span>
          </Link>

          <Link
            to="/matching"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              03
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              MATCH MENTORS & MENTEES
            </span>
          </Link>

          
          <Link
            to="/admin-tasks"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              04
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              ASSIGN MENTOR VOLUNTEER TASKS
            </span>
          </Link>

          <Link
            to="/admin-tasks"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              05
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              ASSIGN MENTEE ACTION ITEMS
            </span>
          </Link>

          <Link
            to="/admin-tasks"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              06
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              VIEW MENTOR VOLUNTEER TASKS
            </span>
          </Link>

          <Link
            to="/admin-goals"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl shadow-sm border border-purple-100 flex items-center gap-4 transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-[#b8dedb] text-[#3c2941] flex items-center justify-center text-xs font-bold">
              07
            </div>
            <span className="text-xs font-extrabold text-slate-800 tracking-wider">
              VIEW GOALS & MEETINGS
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}