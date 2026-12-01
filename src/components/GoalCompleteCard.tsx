import GoalCompleteGraph from "./GoalCompleteGraph";

interface GoalCompletionCardProps {
  percent: number;
  compact?: boolean;
}

const GoalCompletionCard = ({
  percent,
  compact = false,
}: GoalCompletionCardProps) => {
  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 flex-col gap-6 rounded-2xl bg-[#FFF9FF] p-5 shadow-sm sm:p-6">
        <h2 className="m-0! text-base! font-semibold! text-[#39263F] sm:text-lg! lg:text-xl!">
          GOAL COMPLETION
        </h2>

        <div className="flex flex-1 items-center justify-center">
          <div className="aspect-square w-full max-w-64">
            <GoalCompleteGraph
              percent={percent}
              trailColor="#DCBFDD"
              className="h-full w-full"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col rounded-3xl bg-[#FFF9FF] p-6 shadow-sm">
      <h1 className="text-3xl font-semibold text-[#39263F]">
        GOAL COMPLETION
      </h1>

      <div className="flex flex-1 items-center justify-center">
        <GoalCompleteGraph
          percent={percent}
          trailColor="#DCBFDD"
          className="h-64 w-64"
        />
      </div>
    </div>
  );
};

export default GoalCompletionCard;