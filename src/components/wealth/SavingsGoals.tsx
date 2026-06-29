import { SavingsGoalsClient, SavingsGoal } from "./SavingsGoalsClient";

interface SavingsGoalsProps {
  userCurrency: string;
  initialGoals: SavingsGoal[];
  wallets: any[];
}

export function SavingsGoals({ userCurrency, initialGoals, wallets }: SavingsGoalsProps) {
  return <SavingsGoalsClient initialGoals={initialGoals} userCurrency={userCurrency} wallets={wallets} />;
}
