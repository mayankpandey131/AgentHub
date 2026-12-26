
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Bot,
  Activity,
  BarChart3,
  Settings,
  Sparkles,
  CalendarClock,
  Mail,
  Search,
} from "lucide-react";

const menuItems = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: "/",
  },
  {
    name: "My Agents",
    icon: Bot,
    href: "/agents",
  },
  {
    name: "Scheduled Agents",
    icon: CalendarClock,
    href: "/schedules",
  },
  {
    name: "Executions",
    icon: Activity,
    href: "/executions",
  },
  {
    name: "Analytics",
    icon: BarChart3,
    href: "/analytics",
  },
  {
    name: "Gmail Inbox",
    icon: Mail,
    href: "/gmail",
  },
  {
    name: "Slack Search",
    icon: Search,
    href: "/slack",
  },
  {
    name: "Settings",
    icon: Settings,
    href: "/settings",
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#111827] p-5 text-white">
      <div className="mb-10 flex items-center gap-3">
        <div className="rounded-xl bg-violet-600 p-2">
          <Sparkles size={22} />
        </div>

        <h1 className="text-xl font-bold">AgentHub</h1>
      </div>

      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Workspace
      </p>

      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                isActive
                  ? "bg-violet-600/20 text-violet-400"
                  : "text-gray-400 hover:bg-violet-600/20 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl bg-violet-600/10 p-4">
        <Sparkles className="mb-2 text-violet-400" size={22} />

        <p className="text-sm font-semibold">
          Build smarter with AI
        </p>

        <p className="mt-1 text-xs text-gray-400">
          Create your own intelligent agents.
        </p>
      </div>
    </aside>
  );
}
