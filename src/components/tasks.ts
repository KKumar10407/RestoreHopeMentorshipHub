export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  type: "volunteer" | "mentee";
  completed: boolean;
  assignedMenteeId?: string;
  assignedMenteeName?: string;
  claimedById?: string;
  claimedByName?: string;
  claimedByRole?: "mentor" | "mentee";
}