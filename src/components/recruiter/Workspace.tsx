import type { ReactNode } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export function RoomIntro({ children }: { children: ReactNode }) {
  return (
    <section className="panel flex flex-col items-center justify-between gap-4 overflow-hidden bg-linear-to-br from-card to-[#16332e] px-6 py-5 sm:flex-row sm:px-9">
      <div className="w-full min-w-0 space-y-4">{children}</div>
      <div
        aria-hidden="true"
        className="studio-art aspect-[400/280] w-48 shrink-0 bg-[url('/studio.svg')] bg-contain bg-center bg-no-repeat sm:w-2/5 sm:max-w-72"
      />
    </section>
  );
}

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

export function roomDate(time: number) {
  return new Date(time).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
