
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";

import Sidebar from "@/components/dashboard/Sidebar";
import SlackMessageSearch from "@/components/dashboard/SlackMessageSearch";
import { prisma } from "@/lib/prisma";

export default async function SlackPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const slackAccount = await prisma.slackAccount.findUnique({
    where: {
      clerkUserId: userId,
    },
    select: {
      userAccessToken: true,
    },
  });

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <Search size={27} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">Slack Search</h1>
            <p className="mt-2 text-sm text-gray-400">
              Search messages across your connected Slack workspace.
            </p>
          </div>
        </div>

        <SlackMessageSearch
          initialUserConnected={Boolean(slackAccount?.userAccessToken)}
        />
      </main>
    </div>
  );
}
