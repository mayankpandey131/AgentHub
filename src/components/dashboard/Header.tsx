
import { Search, Bell } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default function Header() {
  return (
    <header className="flex items-center justify-between border-b border-white/10 bg-[#111827] px-8 py-5 text-white">

      {/* Dashboard Title */}
      <div>
        <h2 className="text-2xl font-bold">
          Dashboard
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Welcome back! Manage your AI agents.
        </p>
      </div>

      {/* Header Actions */}
      <div className="flex items-center gap-5">

        {/* Search Bar */}
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
          <Search size={18} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search..."
            className="w-32 bg-transparent text-sm outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
        >
          <Bell size={20} />
        </button>

        {/* Clerk User Profile */}
        <div className="flex items-center gap-3">

          <UserButton />

          <span className="text-sm font-medium">
            My Account
          </span>

        </div>

      </div>
    </header>
  );
}
