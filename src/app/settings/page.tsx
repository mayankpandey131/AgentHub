
import Image from "next/image";
import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import GmailIntegrationCard from "@/components/dashboard/GmailIntegrationCard";
import { prisma } from "@/lib/prisma";
import {
  User,
  Mail,
  ShieldCheck,
  Bot,
  Database,
  BrainCircuit,
  Settings as SettingsIcon,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Search,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default async function SettingsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Get connected Gmail account.
  const googleAccount = await prisma.googleAccount.findUnique({
    where: { clerkUserId: userId },
    select: { email: true },
  });

  // Get connected Slack workspace.
  const slackAccount = await prisma.slackAccount.findUnique({
    where: { clerkUserId: userId },
    select: {
      teamId: true,
      teamName: true,
      userAccessToken: true,
    },
  });

  const fullName =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User";

  const email =
    user.primaryEmailAddress?.emailAddress || "No email available";

  const joinedDate = new Date(user.createdAt).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">
        {/* Page Header */}
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <SettingsIcon size={27} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="mt-2 text-sm text-gray-400">
              Manage your account and platform information.
            </p>
          </div>
        </div>

        {/* Profile Section */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111827] p-6">
          <div className="mb-6 flex items-center gap-3">
            <User className="text-violet-400" size={23} />

            <div>
              <h2 className="text-lg font-semibold">
                Profile Information
              </h2>
              <p className="text-sm text-gray-400">
                Your personal account information.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-violet-500/30 bg-violet-500/10">
              {user.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt="Profile"
                  width={80}
                  height={80}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User size={35} className="text-violet-400" />
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <p className="text-xs text-gray-500">Full Name</p>
                <p className="font-medium">{fullName}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Email Address</p>
                <p className="flex items-center gap-2 font-medium">
                  <Mail size={15} className="text-violet-400" />
                  {email}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3">
              <UserButton />
              <p className="text-xs text-gray-500">
                Manage your profile
              </p>
            </div>
          </div>
        </section>

        {/* Connected Integrations */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111827] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <ExternalLink size={23} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Connected Integrations
              </h2>
              <p className="text-sm text-gray-400">
                Connect external applications with AgentHub.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Gmail Integration */}
            <GmailIntegrationCard
              initialEmail={googleAccount?.email || null}
            />

            {/* Slack Bot Integration */}
            <div className="rounded-xl border border-white/5 bg-[#0B1120] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#4A154B]/20 text-[#E8A6E8]">
                    <Bot size={30} />
                  </div>

                  <div>
                    <h3 className="text-base font-semibold">Slack</h3>
                    <p className="mt-1 text-sm text-gray-400">
                      Connect your Slack workspace with AgentHub.
                    </p>
                  </div>
                </div>

                {slackAccount ? (
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-400">
                    <CheckCircle2 size={14} />
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-gray-500/10 px-3 py-1.5 text-xs font-medium text-gray-400">
                    Not Connected
                  </span>
                )}
              </div>

              {slackAccount ? (
                <div className="mt-5 rounded-lg border border-green-500/20 bg-green-500/5 p-4">
                  <div className="flex items-center gap-2 text-sm text-green-400">
                    <CheckCircle2 size={17} />
                    <span className="font-medium">
                      Slack workspace connected successfully
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="text-xs text-gray-500">
                      Workspace Name
                    </p>
                    <p className="mt-1 font-medium">
                      {slackAccount.teamName}
                    </p>
                  </div>

                  <p className="mt-3 break-all text-xs text-gray-500">
                    Workspace ID: {slackAccount.teamId}
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  <Link
                    href="/api/integrations/slack/connect"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#611F69] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A287F]"
                  >
                    <Bot size={17} />
                    Connect Slack
                  </Link>

                  <p className="mt-3 text-xs text-gray-500">
                    Connect your workspace to read channel messages and use
                    AI-powered Slack features.
                  </p>
                </div>
              )}
            </div>

            {/* Slack Search Shortcut */}
            <Link
              href="/slack"
              className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0B1120] p-4 transition hover:border-violet-500/40 hover:bg-violet-500/5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                  <Search size={21} />
                </div>

                <div>
                  <p className="font-medium">Slack Message Search</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Search messages across your Slack workspace.
                  </p>
                </div>
              </div>

              <span className="text-sm font-medium text-violet-400">
                Open →
              </span>
            </Link>
          </div>
        </section>

        {/* Account Details */}
        <section className="mb-6 mt-6 rounded-xl border border-white/10 bg-[#111827] p-6">
          <div className="mb-6 flex items-center gap-3">
            <ShieldCheck className="text-violet-400" size={23} />

            <div>
              <h2 className="text-lg font-semibold">Account Details</h2>
              <p className="text-sm text-gray-400">
                Information about your AgentHub account.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-lg border border-white/5 bg-[#0B1120] p-4">
              <p className="mb-2 text-xs text-gray-500">Account ID</p>
              <p className="break-all text-sm font-medium">{userId}</p>
            </div>

            <div className="rounded-lg border border-white/5 bg-[#0B1120] p-4">
              <div className="mb-2 flex items-center gap-2 text-gray-500">
                <CalendarDays size={14} />
                <p className="text-xs">Member Since</p>
              </div>
              <p className="text-sm font-medium">{joinedDate}</p>
            </div>

            <div className="rounded-lg border border-white/5 bg-[#0B1120] p-4">
              <p className="mb-2 text-xs text-gray-500">
                Authentication Provider
              </p>
              <p className="text-sm font-medium">
                Clerk Authentication
              </p>
            </div>

            <div className="rounded-lg border border-white/5 bg-[#0B1120] p-4">
              <p className="mb-2 text-xs text-gray-500">Account Status</p>
              <span className="inline-flex rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                Active
              </span>
            </div>
          </div>
        </section>

        {/* Platform Information */}
        <section className="rounded-xl border border-white/10 bg-[#111827] p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">
              Platform Information
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Technologies powering AgentHub.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TechnologyCard
              icon={<BrainCircuit size={23} />}
              name="AI Engine"
              technology="Groq API"
              description="Powers AI agent responses and task execution."
            />

            <TechnologyCard
              icon={<Database size={23} />}
              name="Database"
              technology="Neon PostgreSQL"
              description="Stores agents and execution history."
            />

            <TechnologyCard
              icon={<Database size={23} />}
              name="ORM"
              technology="Prisma"
              description="Handles database queries and operations."
            />

            <TechnologyCard
              icon={<Bot size={23} />}
              name="Application"
              technology="Next.js"
              description="Powers the AgentHub web application."
            />
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
            <div>
              <p className="text-sm font-semibold">AgentHub</p>
              <p className="mt-1 text-xs text-gray-500">
                AI Agent Management Platform
              </p>
            </div>

            <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-400">
              Version 1.0
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

function TechnologyCard({
  icon,
  name,
  technology,
  description,
}: {
  icon: React.ReactNode;
  name: string;
  technology: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-[#0B1120] p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
        {icon}
      </div>

      <p className="text-xs text-gray-500">{name}</p>
      <h3 className="mt-1 font-semibold">{technology}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-400">
        {description}
      </p>
    </div>
  );
}
