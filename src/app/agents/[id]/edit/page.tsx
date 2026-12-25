
export const instant = false;

import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import EditAgentForm from "@/components/agents/EditAgentForm";

interface EditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditAgentPage({
  params,
}: EditPageProps) {

  // 1. Authenticate user
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 2. Get agent ID
  const { id } = await params;

  // 3. Fetch agent from database
  const agent = await prisma.agent.findFirst({
    where: {
      id,
      clerkUserId: userId,
    },
  });

  // 4. Check agent existence
  if (!agent) {
    notFound();
  }

  // 5. Pass complete agent details to edit form
  return <EditAgentForm agent={agent} />;
}
