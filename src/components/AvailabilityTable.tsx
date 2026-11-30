import { DAYS, SLOTS } from "../types";
import type { Availability, Day, SlotKey } from "../types";

interface AvailabilityTableProps {
  availability: Availability;
  isEditing: boolean;
  onToggleEdit: () => void;
  onToggleSlot: (day: Day, slot: SlotKey) => void;
}

export default function AvailabilityTable({
  availability,
  isEditing,
  onToggleEdit,
  onToggleSlot,
}: AvailabilityTableProps) {
  return (
    <section className="rounded-2xl border border-[#e2cbe7] bg-[#fffaff] p-4 text-[#3c2941] sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-semibold uppercase leading-6 sm:text-lg">
          Availability
        </h2>

        <button
          type="button"
          className="h-9 shrink-0 rounded-lg bg-[#b8dedb] px-4 text-[11px] font-medium uppercase hover:bg-[#abd4d0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b3f73] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:h-10 sm:px-5 sm:text-xs"
          onClick={onToggleEdit}
        >
          {isEditing ? "Save availability" : "Edit availability"}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-center text-xs sm:text-sm">
          <caption className="sr-only">
            Weekly availability
          </caption>

          <thead>
            <tr>
              <th
                scope="col"
                className="w-[28%] rounded-l-lg bg-[#b8dedb] px-2 py-2 text-left text-[10px] font-medium uppercase sm:w-[22%] sm:text-xs"
              >
                Day
              </th>

              {SLOTS.map((slot) => (
                <th
                  scope="col"
                  key={slot.key}
                  className="bg-[#b8dedb] px-1 py-2 text-[10px] font-medium last:rounded-r-lg sm:px-2 sm:text-xs"
                >
                  <span className="block font-semibold uppercase leading-4">
                    {slot.label}
                  </span>

                  <span className="block text-[9px] font-normal leading-4 sm:text-[11px]">
                    {slot.hours}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {DAYS.map((day) => (
              <tr
                key={day}
                className="border-b border-[#e2cbe7] last:border-b-0"
              >
                <th
                  scope="row"
                  className="px-2 py-1.5 text-left text-[10px] font-normal uppercase leading-5 sm:text-xs"
                >
                  {day}
                </th>

                {SLOTS.map((slot) => {
                  const isOpen = availability[day][slot.key];

                  return (
                    <td
                      key={slot.key}
                      className="px-1 py-1.5 leading-5 sm:px-2"
                    >
                      {isEditing ? (
                        <input
                          type="checkbox"
                          className="h-4 w-4 cursor-pointer accent-[#6b3f73] disabled:cursor-not-allowed"
                          checked={isOpen}
                          aria-label={`${day} ${slot.label}`}
                          onChange={() =>
                            onToggleSlot(day, slot.key)
                          }
                        />
                      ) : isOpen ? (
                        "Available"
                      ) : (
                        "—"
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}