export type Person = { uid: string; name: string; guest?: boolean; email?: string };
export type Permissions = { camera: boolean; microphone: boolean; screen: boolean };
export type Seat = "host" | "panel" | "candidate";
export type RoomInfo = {
  id: string;
  title: string;
  company: string;
  createdAt: number;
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
export const deadline = (r: RoomInfo) =>
  r.endedAt ?? (r.startedAt === null ? r.scheduledAt + 24 * hour : r.startedAt + hour);
export const requirements = {
  camera: "Camera",
  microphone: "Microphone",
  screen: "Screen sharing",
};
