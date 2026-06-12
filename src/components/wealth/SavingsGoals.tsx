import { SavingsGoalsClient } from "./SavingsGoalsClient";

interface SavingsGoalsProps {
  userCurrency: string;
  initialGoals: unknown[];
}

export function SavingsGoals({ userCurrency, initialGoals }: SavingsGoalsProps) {
  return <SavingsGoalsClient initialGoals={initialGoals} userCurrency={userCurrency} />;
}
