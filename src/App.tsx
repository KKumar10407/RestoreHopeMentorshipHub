import { Routes, Route, Outlet, Link } from "react-router";

import NavBar from "./components/NavBar";
import MenteeGoals from "./components/MenteeGoals";
import AdminMatching from "./components/AdminMatching";
import MatchDetails from "./components/MatchDetails";
import AdminGoalsView from "./components/AdminGoalsView";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./components/AdminDashboard"
import AdminTasksDashboard from "./components/AdminTaskDashboard";
import AdminMentees from "./components/AdminMentees";
import AdminMentors from "./components/AdminMentors";

import GoalsActionPage from "./pages/GoalsActionPage";
import GoalsPage from "./pages/GoalsPage";
import MyMentor from "./pages/MyMentor";
import MyMentee from "./pages/MyMentee";
import Profile from "./pages/Profile";
import AdminProfilePage from "./pages/AdminProfilePage";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import LoginSelection from "./pages/LoginSelection";
import MentorTaskPage from "./pages/MentorTaskPage";
import ActionItemsPage from "./pages/ActionItemsPage";
import MenteeActionItemsPage from "./pages/MenteeActionItemsPage";


function DashboardLayout() {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <NavBar />
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/login" element={<LoginSelection />} />
      <Route path="/login/form" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Pages shared by mentors and mentees */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["mentor", "mentee"]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<GoalsActionPage />} />

        {/* Original list layout with live Firebase data */}
        <Route path="/goals" element={<GoalsPage />} />

        {/* Shared forms use Karthik's Firebase handlers. */}
        <Route path="/goals/manage" element={<GoalsActionPage />} />

        <Route path="/profile" element={<Profile />} />
      </Route>

      {/* Mentor dashboard */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["mentor"]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/mentor-dashboard" element={<GoalsActionPage />} />
        <Route path="/my-mentee" element={<MyMentee />} />
        <Route path="/tasks" element={<MentorTaskPage />} />
        <Route path="/action-items" element={<ActionItemsPage />} />
        <Route path="/actions" element={<ActionItemsPage />} />
      </Route>

      {/* Mentee dashboard */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["mentee"]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/mentee-dashboard" element={<MenteeGoals />} />
        <Route path="/mentee/action-items" element={<MenteeActionItemsPage />} />
        <Route path="/my-mentor" element={<MyMentor />} />
      </Route>

      {/* Admin pages */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        {/* Home / Admin Dashboard */}
        <Route path="/" element={<AdminDashboard />} />
        <Route path="/home" element={<AdminDashboard />} />
        {/* Admin section pages */}
        <Route path="/mentors" element={<AdminMentors />} />
         <Route path="/mentees" element={<AdminMentees />} />
        <Route path="/matching" element={<AdminMatching />} />
        <Route path="/admin-tasks" element={<AdminTasksDashboard />} />
        <Route path="/admin-matching" element={<AdminMatching />} />
        <Route path="/admin/profiles/:userId" element={<AdminProfilePage />} />
        <Route path="/match-details/:id" element={<MatchDetails />} />
        <Route path="/admin-goals" element={<AdminGoalsView />} />
      </Route>

      <Route
        path="*"
        element={
          <main className="p-6 text-left">
            <p>Page not found.</p>

            <Link
              to="/profile"
              className="mt-4 inline-block underline"
            >
              Go to profile
            </Link>
          </main>
        }
      />
    </Routes>
  );
}