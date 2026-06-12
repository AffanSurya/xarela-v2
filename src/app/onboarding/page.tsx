import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { WizardClient } from "@/components/onboarding/WizardClient";

export default async function OnboardingPage() {
  const session = await auth();
  
  if (!session?.user) {
    redirect("/sign-in");
  }

  // If already completed, don't show the wizard
  if (session.user.hasCompletedOnboarding) {
    redirect("/dashboard");
  }

  const userCurrency = session.user.currency || "IDR";

  return <WizardClient userCurrency={userCurrency} />;
}
