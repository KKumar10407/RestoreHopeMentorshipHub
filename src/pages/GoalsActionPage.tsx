import { useState } from "react";
// import { useNavigate } from "react-router";
import ActionCard from '../components/ActionCard';
import GoalCompleteCard from "../components/GoalCompleteCard";
import TaskSections from "../components/TaskSections.tsx";
//import NavBar from "../components/NavBar";
import { useMentorGoals } from "../GoalsHandler";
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
];

interface GoalsActionPageProps {
    percent?: number;
    actions?: Action[];
}


const GoalsActionPage = ({ percent = 0, actions = posActions }: GoalsActionPageProps) => {
    const [openCard, setOpenCard] = useState<string | null>(null);
    const [notice, setNotice] = useState("");
    const { mentorId, goals, percent: goalPercent, error, loading, unpaired } = useMentorGoals();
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


    return (
        <div className="bg-[#F2DDF2]">
        <div className="flex flex-col px-6 pb-10 bg-[#F2DDF2] md:h-[calc(100vh-5rem)] md:overflow-hidden md:px-48">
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
                    {actions.map((action, i) => (
                        <ActionCard
                            key={action.id}
                            taskNum={i + 1}
                            label={action.label}
                            onClick={() => {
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

        </div>

        {/* Volunteer tasks + mentee action items sit below the designed dashboard screen */}
        <div className="px-6 pb-10 md:px-48">
            <TaskSections />
        </div>
        </div>
    );



}

export default GoalsActionPage;
