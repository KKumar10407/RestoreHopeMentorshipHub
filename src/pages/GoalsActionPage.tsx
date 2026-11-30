import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { auth } from "../firebaseConfig";
// import { useNavigate } from "react-router";
import ActionCard from '../components/ActionCard';
import GoalCompleteCard from "../components/GoalCompleteCard";
//import NavBar from "../components/NavBar";
import { useMentorGoals } from "../GoalsHandler";
import { VolunteerModal } from "../components/VolunteerModal";
import { claimVolunteerTask, loadVolunteerTasks } from "../VolunteerData";
import type { VolunteerTask } from "../VolunteerData";
import { addGoal, logMeeting, setGoalCompleted } from "../GoalsData";
import { AddGoalModal, LogMeetingModal, UpdateGoalModal } from "../components/GoalModals";

// interface CardTemplate {
//     id: 'meeting' | 'add' | 'update';
//     label: string;
//     taskNum: number;
//     description: string;
// }

interface Action {
    id: string;
    label: string;
}

const posActions: Action[] = [
    { id: "meeting", label: "LOG MEETING" },
    { id: "add", label: "ADD GOAL" },
    { id: "update", label: "UPDATE GOAL" },
    { id: "volunteer", label: "SIGN UP TO VOLUNTEER" },
    { id: "actionItems", label: "VIEW MENTEE ACTION ITEMS" },
];

interface GoalsActionPageProps {
    percent?: number;
    actions?: Action[];
}


const GoalsActionPage = ({ percent = 0, actions = posActions }: GoalsActionPageProps) => {
    const navigate = useNavigate();
    const [openCard, setOpenCard] = useState<string | null>(null);
    const [notice, setNotice] = useState("");
    const { uid, role, mentorId, goals, percent: goalPercent, error, loading, unpaired } = useMentorGoals();
    const [volunteerState, setVolunteerState] = useState<{
        uid: string; tasks: VolunteerTask[]; error: string;
    }>({ uid: "", tasks: [], error: "" });
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        if (!uid || role !== "mentor") return;
        let active = true;
        const isCurrent = () => active && auth.currentUser?.uid === uid;
        void loadVolunteerTasks().then((tasks) => {
            if (isCurrent()) setVolunteerState({ uid, tasks, error: "" });
        }).catch((cause) => {
            if (!isCurrent()) return;
            console.error("Loading volunteer tasks failed:", cause);
            setVolunteerState({ uid, tasks: [], error: "Unable to load volunteer tasks. Refresh and try again." });
        });
        return () => { active = false; };
    }, [uid, role]);

    const visibleActions = actions.filter((action) =>
        role === "mentor" || (action.id !== "volunteer" && action.id !== "actionItems")
    );
    const openTasks = volunteerState.uid === uid && role === "mentor"
        ? volunteerState.tasks.filter((task) => task.claimedBy === null) : [];
    const shownPercent = goals.length > 0 ? goalPercent : percent;

    const closeCard = () => setOpenCard(null);

    function requireUid() {
        if (!mentorId) throw new Error("Your mentor match has not been assigned yet.");
        return mentorId;
    }

    async function handleLogMeeting(date: string, duration: string, notes: string) {
        await logMeeting(requireUid(), date, duration, notes);
        setNotice("Meeting saved.");
    }

    async function handleAddGoal(title: string, targetDate: string) {
        await addGoal(requireUid(), title, targetDate);
        setNotice("Goal added.");
    }

    async function handleUpdateGoal(goalId: string, completed: boolean) {
        await setGoalCompleted(goalId, completed);
        setNotice("Goal updated.");
    }


    async function handleVolunteerSignUp(taskId: string) {
        if (role !== "mentor" || !uid || auth.currentUser?.uid !== uid) {
            throw new Error("Sign in as a mentor to volunteer.");
        }
        const callerUid = uid;
        const isCurrent = () => mounted.current && auth.currentUser?.uid === callerUid;
        const claimed = await claimVolunteerTask(taskId, callerUid);
        if (!isCurrent()) return;
        let refreshFailed = false;
        try {
            const tasks = await loadVolunteerTasks();
            if (isCurrent()) setVolunteerState({ uid: callerUid, tasks, error: "" });
        } catch (cause) {
            if (!isCurrent()) return;
            console.error("Refreshing volunteer tasks failed:", cause);
            refreshFailed = true;
            setVolunteerState((previous) => previous.uid === callerUid
                ? { ...previous, tasks: previous.tasks.filter((task) => task.id !== taskId) }
                : previous);
        }
        if (!isCurrent()) return;
        if (!claimed) throw new Error("Someone else just signed up for that task.");
        setNotice(refreshFailed
            ? "You're signed up to volunteer. Refresh to see the latest tasks."
            : "You're signed up to volunteer.");
    }

    return (
        <div className="bg-[#F2DDF2]">
        <div className="flex flex-col px-6 pb-10 bg-[#F2DDF2] md:h-[calc(100vh-5rem)] md:overflow-y-auto md:px-48">
            <h1 className="text-4xl text-[#39263F] font-bold my-10">
                GOALS
            </h1>

            {error && (
                <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>
            )}
            {unpaired && (
                <p role="status" className="mb-4 text-sm text-[#39263F]">Mentor match coming soon...</p>
            )}
            {notice && (
                <p role="status" className="mb-4 text-sm text-[#39263F]">
                    {notice}
                </p>
            )}

            <div className="flex min-h-0 flex-1 flex-col gap-10 md:flex-row">

                <div className="flex md:min-h-0 md:w-2/5">
                    {/* Change number here tochange percentage */}
                    <GoalCompleteCard percent={shownPercent} />
                </div>

                <div className="flex flex-col font-semibold gap-5 md:min-h-0 md:w-3/5">
                    {visibleActions.map((action, i) => (
                        <ActionCard
                            key={action.id}
                            taskNum={i + 1}
                            label={action.label}
                            onClick={() => {
                                if (action.id === "volunteer" || action.id === "actionItems") {
                                    if (role !== "mentor" || !uid || auth.currentUser?.uid !== uid) {
                                        setNotice("Sign in as a mentor to use this action.");
                                        return;
                                    }
                                    if (action.id === "actionItems") {
                                        setNotice("");
                                        navigate("/actions");
                                        return;
                                    }
                                    if (volunteerState.uid !== uid) {
                                        setNotice("Loading volunteer tasks. Please try again shortly.");
                                        return;
                                    }
                                    if (volunteerState.error) {
                                        setNotice(volunteerState.error);
                                        return;
                                    }
                                    setNotice("");
                                    setOpenCard("volunteer");
                                    return;
                                }
                                if (loading) {
                                    setNotice("Loading your goals. Please try again shortly.");
                                    return;
                                }
                                if (unpaired || !mentorId) {
                                    setNotice("Your mentor match has not been assigned yet.");
                                    return;
                                }
                                if (error) {
                                    setNotice(error);
                                    return;
                                }
                                setNotice("");
                                setOpenCard(action.id);
                            }}
                        />
                    ))}
                </div>

                {/* <div className="flex min-h-0 flex-col font-semibold gap-5 md:w-3/5">
                    <ActionCard
                        taskNum={1}
                        label="LOG MEETING"
                        onClick={() => setOpenCard('meeting')}
                    />

                    <ActionCard
                        taskNum={2}
                        label="ADD GOAL"
                        onClick={() => setOpenCard('add')}
                    />

                    <ActionCard
                        taskNum={3}
                        label="UPDATE GOAL"
                        onClick={() => setOpenCard('update')}
                    />
                </div> */}


            </div>
            {/* {openCard && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6"
                    onClick={() => setOpenCard(null)}
                >
                    <div
                        className="w-full max-w-md rounded-3xl bg-[#FFF9FF] p-8 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="mb-4 text-2xl font-bold text-[#39263F]">
                            {actions.find((a) => a.id === openCard)?.label}
                        </h2>
                        <p className="mb-6 text-[#39263F]">
                            You clicked "{openCard}"!! The real form will go here...
                        </p>
                        <button
                            onClick={() => setOpenCard(null)}
                            className="rounded-xl bg-[#B8DEDA] px-6 py-2 text-[#39263F]"
                        >
                            CLOSE
                        </button>
                    </div>
                </div>
            )} */}

            {openCard === "meeting" && (
                <LogMeetingModal onClose={closeCard} onLogMeeting={handleLogMeeting} />
            )}
            {openCard === "add" && (
                <AddGoalModal onClose={closeCard} onAddGoal={handleAddGoal} />
            )}
            {openCard === "update" && (
                <UpdateGoalModal onClose={closeCard} goals={goals} onUpdateGoal={handleUpdateGoal} />
            )}
            {openCard === "volunteer" && role === "mentor" && (
                <VolunteerModal onClose={closeCard} tasks={openTasks} onSignUp={handleVolunteerSignUp} />
            )}

        </div>

        </div>
    );



}

export default GoalsActionPage;
