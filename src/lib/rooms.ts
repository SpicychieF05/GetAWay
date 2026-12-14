export type Person = { uid: string; name: string; held?: boolean; guest?: boolean; email?: string };
export type Permissions = { camera: boolean; microphone: boolean; screen: boolean };
export type Seat = "host" | "panel" | "candidate";
export type RoomInfo = {
  id: string;
  title: string;
  company: string;
  createdAt: number;
  durationMinutes?: number;
  scheduledAt: number;
  startedAt: number | null;
  endedAt: number | null;
  locked: boolean;
  panelEnabled: boolean;
  accountRequired?: boolean;
  permissions: Permissions;
};
export interface Attendance extends Person {
  joinedAt: number;
  seat: Seat;
}
export type HostDetails = {
  pin?: string;
  attendance?: Attendance[];
  waiting: Person[];
  panel: Person[];
  active: Person | null;
  earlyNote: string;
  completed: number;
};
export type RoomView = RoomInfo & {
  seat: Seat;
  status: "waiting" | "active" | "joined" | "finished" | "removed" | "ended";
  sessionId: string | null;
  mediaId: string | null;
  host?: HostDetails;
};
export const hour = 3600000;
export const durations = [10, 15, 20, 25, 30];
export const minute = 60000;
export const dailyLimit = 180 * minute;
export const durationMs = (r: RoomInfo) =>
  Math.round((r.durationMinutes ?? (r.startedAt === null ? 15 : 60)) * minute);

export type Usage = { updatedAt: number; usedMs: number; running: Record<string, number> };
const day = 24 * hour;
// Charge each running room only through its deadline, even if nobody returns to close it.
export function settle(previous: Partial<Usage> | undefined, time: number): Usage {
  const updatedAt = Math.max(time, previous?.updatedAt ?? time);
  const midnight = Math.floor(updatedAt / day) * day;
  const from = Math.max(midnight, previous?.updatedAt ?? updatedAt);
  let usedMs = (previous?.updatedAt ?? 0) >= midnight ? (previous?.usedMs ?? 0) : 0;
  const running: Record<string, number> = {};
  for (const [id, end] of Object.entries(previous?.running ?? {})) {
    usedMs += Math.max(0, Math.min(updatedAt, end) - from);
    if (end > updatedAt) running[id] = end;
  }
  return { updatedAt, usedMs, running };
}
// Reserve overlapping time on each UTC day without charging it up front.
export function available(usage: Usage) {
  const now = usage.updatedAt;
  const reset = (Math.floor(now / day) + 1) * day;
  let today = dailyLimit - usage.usedMs,
    tomorrow = dailyLimit;
  for (const end of Object.values(usage.running)) {
    today -= Math.min(end, reset) - now;
    tomorrow -= Math.max(0, end - reset);
  }
  return Math.max(0, today < reset - now ? today : reset - now + tomorrow);
}
export const deadline = (r: RoomInfo) =>
  r.endedAt ?? (r.startedAt === null ? r.scheduledAt + 24 * hour : r.startedAt + durationMs(r));
export const requirements = {
  camera: "Camera",
  microphone: "Microphone",
  screen: "Screen sharing",
};
