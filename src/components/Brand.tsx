import Image from "next/image";
import mark from "@/app/icon.svg";

export function Brand() {
  return (
    <span className="inline-flex items-center gap-3 text-xl font-semibold tracking-tight">
      <Image src={mark} alt="" width={28} height={28} unoptimized />
      GetAWay
    </span>
  );
}

export function RoomId({ id }: { id: string }) {
  return (
    <span className="room-id" title={id}>
      <span className="sr-only">Room </span>
      {id.length === 36 ? id.slice(0, 8) : id}
    </span>
  );
}
