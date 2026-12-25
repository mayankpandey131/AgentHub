
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  description: string;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111827] p-5 text-white">

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          {title}
        </p>

        <Icon size={22} className="text-violet-400" />
      </div>

      <h3 className="mt-4 text-3xl font-bold">
        {value}
      </h3>

      <p className="mt-2 text-xs text-gray-500">
        {description}
      </p>

    </div>
  );
}
