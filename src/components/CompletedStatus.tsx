export default function CompletedStatus({ completed }: { completed: boolean }) {
  return (
    <span
      className={`inline-block w-32 shrink-0 whitespace-nowrap rounded-lg py-1 text-center text-xs ${
        completed ? "bg-[#B8DEDA]" : "bg-[#EE7B7B]"
      }`}
    >
      {completed ? "COMPLETED" : "NOT COMPLETED"}
    </span>
  );
}