export interface InfoRow {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

interface InfoCardProps {
  title: string;
  rows: InfoRow[];
  isEditing: boolean;
}

export default function InfoCard({
  title,
  rows,
  isEditing,
}: InfoCardProps) {
  return (
    <section className="h-full rounded-2xl border border-[#e2cbe7] bg-[#fffaff] p-4 text-[#3c2941] sm:p-5">
      <h2 className="mb-2 text-base font-semibold uppercase leading-6 sm:text-lg">
        {title}
      </h2>

      <dl>
        {rows.map((row) => (
          <div
            key={row.label}
            className="border-b border-[#e2cbe7] py-2 last:border-b-0 last:pb-0"
          >
            <dt className="text-[11px] uppercase leading-4 sm:text-xs">
              {row.label}
            </dt>

            <dd className="m-0 mt-1 min-h-5 break-words text-sm leading-5">
              {isEditing ? (
                <input
                  className="w-full min-w-0 rounded-md border border-[#e2cbe7] bg-white px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b3f73]"
                  value={row.value}
                  aria-label={row.label}
                  onChange={(event) =>
                    row.onChange(event.target.value)
                  }
                />
              ) : (
                row.value || "..."
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}