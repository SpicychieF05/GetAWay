import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ReactNode } from "react";
import type { Room } from "@/store/localWorkspace";

export function PageHeader({
  title,
  description,
  create,
}: {
  title: string;
  description?: string;
  create?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        {description && <p className="description">{description}</p>}
      </div>
      {create && (
        <Link className={buttonVariants()} href="/recruiter/initialize">
          <Plus />
          New interview
        </Link>
      )}
    </div>
  );
}

export function Metrics({ rooms, last }: { rooms: Room[]; last?: ReactNode }) {
  const items = [
    { label: "Interviews", value: rooms.length },
    { label: "Candidates", value: rooms.filter((room) => room.candidate).length },
    {
      label: last ? "Latest room" : "Avg. duration",
      value: last || <span title="No duration recorded">—</span>,
    },
  ];
  return (
    <dl className="panel grid grid-cols-3 divide-x py-5 sm:py-6">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-w-0 flex-col justify-between gap-3 px-3 sm:px-6 lg:px-8"
        >
          <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
          <dd className="flex min-h-8 items-center text-2xl font-medium tracking-tight sm:text-[32px]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function roomDate(time: number) {
  return new Date(time).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RoomIntro({ children }: { children: ReactNode }) {
  return (
    <section className="panel flex flex-col-reverse items-center justify-between gap-4 overflow-hidden p-6 sm:flex-row sm:gap-8 sm:px-8 lg:px-12 lg:py-10">
      <div className="w-full max-w-sm">{children}</div>
      <div
        aria-hidden="true"
        className="aspect-[400/280] w-full max-w-64 bg-[url('/studio.svg')] bg-contain bg-center bg-no-repeat sm:w-1/2 sm:max-w-[400px]"
      />
    </section>
  );
}
