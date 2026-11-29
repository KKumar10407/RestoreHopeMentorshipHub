import { Routes, Route, Outlet } from "react-router";

import NavBar from "./components/NavBar";
import MentorGoals from "./components/Goals";
import MenteeGoals from "./components/MenteeGoals";
import AdminMatching from "./components/AdminMatching";
import MatchDetails from "./components/MatchDetails";

import GoalsActionPage from "./pages/GoalsActionPage";
import GoalsPage from "./pages/GoalsPage";
import Profile from "./pages/Profile";
import Signup from "./pages/Signup";
import Login from "./pages/Login";

function DashboardLayout() {
  return (
    <>
      <NavBar />
      <Outlet />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/profile" element={<Profile />} />

      <Route element={<DashboardLayout />}>
        <Route path="/" element={<GoalsActionPage />} />
        <Route path="/goals" element={<GoalsPage />} />

        <Route
          path="/mentor-dashboard"
          element={<MentorGoals />}
        />

        <Route
          path="/mentee-dashboard"
          element={<MenteeGoals />}
        />

        <Route
          path="/admin-matching"
          element={<AdminMatching />}
        />

        <Route
          path="/match-details/:id"
          element={<MatchDetails />}
        />
      </Route>
    </Routes>
  );
}