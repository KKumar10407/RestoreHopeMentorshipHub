interface ProfileHeaderProps {
  name: string;
  isEditing: boolean;
  onNameChange: (name: string) => void;
  onToggleEdit: () => void;
}

export default function ProfileHeader({
  name,
  isEditing,
  onNameChange,
  onToggleEdit,
}: ProfileHeaderProps) {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e2cbe7] bg-[#fffaff] px-4 py-3 sm:gap-6 sm:px-5">
      <div
        className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#b8dedb] sm:h-28 sm:w-28"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle
            cx="50"
            cy="32"
            r="18"
            fill="#6b3f73"
          />

          <path
            d="M14 92c4-24 20-34 36-34s32 10 36 34z"
            fill="#6b3f73"
          />
        </svg>
      </div>

      {isEditing ? (
        <input
          className="min-w-0 flex-1 rounded-lg border border-[#e2cbe7] bg-white px-3 py-2 text-2xl font-semibold text-[#3c2941] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b3f73] sm:text-3xl lg:text-4xl"
          value={name}
          aria-label="Your name"
          onChange={(event) => onNameChange(event.target.value)}
        />
      ) : (
        <h1 className="m-0 min-w-0 flex-1 break-words text-2xl font-semibold leading-tight text-[#3c2941] sm:text-3xl lg:text-4xl">
          {name || "[NAME]"}
        </h1>
      )}

      <button
        type="button"
        className="h-9 w-full shrink-0 rounded-lg bg-[#b8dedb] px-5 text-xs font-medium uppercase text-[#3c2941] hover:bg-[#abd4d0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b3f73] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:h-10 sm:w-auto sm:min-w-[156px]"
        onClick={onToggleEdit}
      >
        {isEditing ? "Save profile" : "Edit profile"}
      </button>
    </section>
  );
}