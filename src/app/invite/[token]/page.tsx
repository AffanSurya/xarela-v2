import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { walletInvites, wallets, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { AcceptInviteButton } from "./AcceptInviteButton";

export default async function InvitePage(props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/api/auth/signin?callbackUrl=/invite/${params.token}`);
  }

  // Fetch invite details
  const [invite] = await db
    .select({
      id: walletInvites.id,
      role: walletInvites.role,
      expiresAt: walletInvites.expiresAt,
      walletName: wallets.name,
      ownerName: users.name,
    })
    .from(walletInvites)
    .innerJoin(wallets, eq(walletInvites.walletId, wallets.id))
    .innerJoin(users, eq(wallets.userId, users.id))
    .where(eq(walletInvites.token, params.token))
    .limit(1);

  if (!invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-rose-500">Invalid Invite</h1>
          <p className="text-zinc-400">This invite link is invalid or has been deleted.</p>
        </div>
      </div>
    );
  }

  if (new Date() > invite.expiresAt) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-rose-500">Invite Expired</h1>
          <p className="text-zinc-400">This invite link has expired. Please ask for a new one.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-8 max-w-md w-full text-center space-y-6">
        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">🤝</span>
        </div>
        <h1 className="text-2xl font-bold text-white">
          You&apos;re Invited!
        </h1>
        <p className="text-zinc-400 text-sm leading-relaxed">
          <strong className="text-zinc-200">{invite.ownerName}</strong> has invited you to access their wallet: <strong className="text-zinc-200">{invite.walletName}</strong>. 
          You will have <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded-md font-mono text-xs">{invite.role}</span> permissions.
        </p>

        <AcceptInviteButton token={params.token} />
      </div>
    </div>
  );
}
