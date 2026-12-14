import { Video } from "lucide-react";
export function InvitationBanner({ title, company }: { title: string; company: string }) {
  return (
    <div className="flex items-center justify-between gap-3 overflow-hidden rounded-2xl bg-[#cbbfff] p-5 text-left text-[#201a32]">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
          <Video size={16} />
          GetAWay
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight break-words">{title}</h2>
        <p className="mt-1 break-words text-sm">{company}</p>
      </div>
      <svg
        viewBox="0 0 100 110"
        className="w-1/4 max-w-24 shrink-0"
        stroke="#201a32"
        strokeWidth="3"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <g transform="rotate(-10 45 40)">
          <rect x="4" y="15" width="65" height="55" rx="12" fill="#87eace" />
          <circle cx="36" cy="35" r="10" fill="#201a32" />
          <path d="M17 62Q36 33 56 62Z" fill="#201a32" />
        </g>
        <g transform="rotate(8 60 70)">
          <rect x="32" y="48" width="63" height="48" rx="12" fill="#ffcf87" />
          <rect x="46" y="62" width="23" height="19" rx="4" fill="#201a32" />
          <path d="M69 69L81 62V82L69 75Z" fill="#201a32" />
        </g>
        <path d="M82 3L85 15L96 19L85 22L82 34L78 22L67 19L78 15Z" fill="#fff9de" />
      </svg>
    </div>
  );
}
