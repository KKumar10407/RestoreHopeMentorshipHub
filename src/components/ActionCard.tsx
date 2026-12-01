interface ActionCardProps {
  taskNum: number;
  label: string;
  onClick: () => void;
  compact?: boolean;
}

const ActionCard = ({
  taskNum,
  label,
  onClick,
  compact = false,
}: ActionCardProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        compact
          ? "flex min-h-24 w-full min-w-0 flex-1 items-center gap-4 rounded-2xl border border-transparent bg-[#FFF9FF] px-4 py-5 text-left shadow-sm hover:border-[#DCBFDD] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73457d] sm:px-6"
          : "flex w-full flex-1 gap-6 items-center rounded-3xl border border-transparent bg-[#FFF9FF] px-8 py-6 text-left shadow-sm"
      }
    >
      <span
        className={
          compact
            ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B8DEDA] text-base text-[#39263F] sm:h-12 sm:w-12 sm:text-lg"
            : "flex h-12 w-12 items-center justify-center rounded-xl bg-[#B8DEDA] text-lg text-[#39263F]"
        }
      >
        {String(taskNum).padStart(2, "0")}
      </span>

      <span
        className={
          compact
            ? "min-w-0 text-base font-semibold leading-snug text-[#39263F] sm:text-lg lg:text-xl"
            : "text-[#39263F] text-3xl"
        }
      >
        {label}
      </span>
    </button>
  );
};

export default ActionCard;