
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import Sidebar from "@/components/dashboard/Sidebar";
import GmailInbox from "@/components/dashboard/GmailInbox";

import { Mail } from "lucide-react";

export default async function GmailPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">

      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">

        {/* Page Header */}
        <div className="mb-8 flex items-center gap-4">

          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
            <Mail size={27} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Gmail Inbox
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Read and manage your Gmail messages inside AgentHub.
            </p>
          </div>

        </div>

        {/* Inbox */}
        <GmailInbox />

      </main>

    </div>
  );
}
