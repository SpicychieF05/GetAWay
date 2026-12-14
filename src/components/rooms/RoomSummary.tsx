"use client";
import { useState } from "react";
import { Clock3, FileText, Users, GraduationCap } from "lucide-react";
import {
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { deadline, type RoomView } from "@/lib/rooms";

const time = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
function elapsed(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function RoomSummary({ room }: { room: RoomView }) {
  const [requested, setRequested] = useState(false);
  const end = deadline(room);
  const attendance = room.host?.attendance;
  const candidates = attendance?.filter((person) => person.seat === "candidate");
  let interviewers = 0,
    guests = 0;
  const points = attendance?.map((person) => {
    if (person.seat === "candidate") guests++;
    else interviewers++;
    return { at: person.joinedAt, interviewers, candidates: guests };
  });
  points?.push({ at: end, interviewers, candidates: guests });
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">
            {room.endedAt && !room.startedAt ? "Room cancelled" : "Room ended"}
          </p>
          <h2 className="page-title">Interview summary</h2>
        </div>
        {room.host && (
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => setRequested(true)}>
              <FileText />
              Request room report
            </Button>
            {requested && (
              <span
                role="status"
                className="rounded-full bg-[#cbbfff] px-4 py-2 text-sm font-semibold text-black"
              >
                Coming soon
              </span>
            )}
          </div>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="panel col-span-2 p-5 sm:col-span-1">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock3 size={17} />
            Interview duration
          </dt>
          <dd className="mt-3 text-3xl font-medium tabular-nums">
            {room.startedAt ? elapsed(end - room.startedAt) : "Never started"}
          </dd>
        </div>
        {attendance && (
          <>
            <div className="panel p-5">
              <dt className="flex items-center gap-2 text-sm text-primary">
                <Users size={17} />
                Interviewers
              </dt>
              <dd className="mt-3 text-3xl">{interviewers}</dd>
            </div>
            <div className="panel p-5">
              <dt className="flex items-center gap-2 text-sm text-[#cbbfff]">
                <GraduationCap size={17} />
                Candidates
              </dt>
              <dd className="mt-3 text-3xl">{guests}</dd>
            </div>
          </>
        )}
      </dl>
      {room.host &&
        (!attendance ? (
          <p className="description">Attendance was not recorded for this older room.</p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
            <div className="panel p-5">
              <h3 className="section-title">People who joined</h3>
              <p className="description">
                Unique room entries, including the host and waiting candidates.
              </p>
              <div className="my-4 flex flex-wrap gap-5 text-sm">
                <span className="text-primary">━ Interviewers</span>
                <span className="text-[#cbbfff]">┄ Candidates</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer
                  initialDimension={{ width: 420, height: 224 }}
                  width="100%"
                  height="100%"
                >
                  <LineChart data={points} margin={{ left: 0, right: 14, top: 10, bottom: 6 }}>
                    <CartesianGrid vertical={false} stroke="#ffffff18" />
                    <XAxis
                      dataKey="at"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      tickFormatter={time}
                      minTickGap={34}
                      tick={{ fontSize: 11, fill: "#afb9bb" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      width={28}
                      tick={{ fontSize: 12, fill: "#afb9bb" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      labelFormatter={(t) => time(Number(t))}
                      contentStyle={{
                        backgroundColor: "#17191c",
                        borderRadius: 12,
                        borderColor: "#424749",
                      }}
                    />
                    <Line
                      type="stepAfter"
                      dataKey="interviewers"
                      name="Interviewers"
                      stroke="#61e2c0"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="stepAfter"
                      dataKey="candidates"
                      name="Candidates"
                      stroke="#cbbfff"
                      strokeDasharray="6 4"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel max-h-96 overflow-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="sticky top-0 bg-[#292e32]">
                  <tr>
                    <th className="w-12 border-r py-4 text-center text-muted-foreground">#</th>
                    <th className="px-4">Candidate name</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates?.map((person, index) => (
                    <tr key={person.uid} className="border-t even:bg-white/[.025]">
                      <td className="border-r py-3 text-center text-muted-foreground">
                        {index + 1}
                      </td>
                      <td className="break-words px-4 py-3">{person.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!guests && <p className="p-5 text-muted-foreground">No candidates joined.</p>}
            </div>
          </div>
        ))}
    </section>
  );
}
