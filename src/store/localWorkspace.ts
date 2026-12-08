import { preview } from "@/lib/firebase/accounts";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CandidateInfo {
  name: string;
  email: string;
  role: string;
}

export interface Session {
  id: string;
  roomId: string;
  candidateName: string;
  status: "idle" | "running" | "done";
  alerts: string[];
}

export interface Room {
  roomId: string;
  createdAt: number;
  candidate?: CandidateInfo;
  interviewer?: { name: string };
  sessions: Session[];
}

interface LocalWorkspaceState {
  rooms: Record<string, Room>;
  settings: {
    micEnabled: boolean;
    cameraEnabled: boolean;
  };

  createRoom: () => string;
  updateCandidate: (roomId: string, candidate: CandidateInfo) => void;
  updateSettings: (settings: Partial<LocalWorkspaceState["settings"]>) => void;
}

export const useLocalWorkspace = create<LocalWorkspaceState>()(
  persist(
    (set) => ({
      rooms: {},
      settings: {
        micEnabled: true,
        cameraEnabled: true,
      },

      createRoom: () => {
        const roomId = crypto.randomUUID();

        const newRoom: Room = {
          roomId,
          createdAt: Date.now(),
          sessions: [
            {
              id: `sess-${Date.now()}`,
              roomId,
              candidateName: "",
              status: "idle",
              alerts: [],
            },
          ],
        };

        set((state) => ({
          rooms: { ...state.rooms, [roomId]: newRoom },
        }));

        return roomId;
      },

      updateCandidate: (roomId, candidate) => {
        set((state) => {
          const room = state.rooms[roomId];
          if (!room) return state;

          return {
            rooms: {
              ...state.rooms,
              [roomId]: {
                ...room,
                candidate,
                sessions: room.sessions.map((s, i) =>
                  i === 0 ? { ...s, candidateName: candidate.name } : s,
                ),
              },
            },
          };
        });
      },

      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }));
      },
    }),
    {
      // Keep the original key so existing local reports remain readable.
      name: "getaway-mock-storage",
      skipHydration: !preview,
      merge: (saved, current) => ({
        ...current,
        rooms: {},
        settings: { micEnabled: true, cameraEnabled: true },
        ...(saved as Partial<LocalWorkspaceState>),
      }),
    },
  ),
);
