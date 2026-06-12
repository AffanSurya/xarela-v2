import { SavingsGoalsClient, SavingsGoal } from "./SavingsGoalsClient";

interface SavingsGoalsProps {
  userCurrency: string;
  initialGoals: SavingsGoal[];
}

export function SavingsGoals({ userCurrency, initialGoals }: SavingsGoalsProps) {
  return <SavingsGoalsClient initialGoals={initialGoals} userCurrency={userCurrency} />;
}
