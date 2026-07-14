import { SavingsGoalsClient, SavingsGoal } from "./SavingsGoalsClient";

interface Wallet {
  id: string;
  name: string;
  balance: string | number;
}

interface SavingsGoalsProps {
  userCurrency: string;
  initialGoals: SavingsGoal[];
  wallets: Wallet[];
}

export function SavingsGoals({ userCurrency, initialGoals, wallets }: SavingsGoalsProps) {
  return <SavingsGoalsClient initialGoals={initialGoals} userCurrency={userCurrency} wallets={wallets} />;
}
