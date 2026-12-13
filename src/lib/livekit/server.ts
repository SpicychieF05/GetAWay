import { AccessToken, RoomServiceClient } from "livekit-server-sdk";

// Server-only credentials. Callers must check admission and derive identity from the session.
export function liveKitServer() {
  const {
    NEXT_PUBLIC_LIVEKIT_URL: url,
    LIVEKIT_API_KEY: key,
    LIVEKIT_API_SECRET: secret,
  } = process.env;
  if (!url || !key || !secret || /[•●*]{3}/.test(secret))
    throw new Error("Missing or masked LiveKit credentials");
  const endpoint = new URL(url);
  const loopback = endpoint.hostname === "127.0.0.1" || endpoint.hostname === "localhost";
  if (
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    endpoint.pathname !== "/" ||
    !(
      endpoint.protocol === "wss:" ||
      (loopback && endpoint.protocol === "ws:" && process.env.NODE_ENV !== "production")
    )
  )
    throw new Error("Invalid LiveKit endpoint");
  endpoint.protocol = endpoint.protocol === "wss:" ? "https:" : "http:";
  const rooms = new RoomServiceClient(endpoint.origin, key, secret);
  return {
    url,
    rooms,
    async joinToken(room: string, identity: string, name?: string, seat?: string, ttl = 120) {
      if (!room.trim() || !identity.trim()) throw new Error("Missing room or identity");
      const token = new AccessToken(key, secret, { identity, name, metadata: seat, ttl });
      token.addGrant({
        roomJoin: true,
        room,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
        canUpdateOwnMetadata: false,
      });
      return token.toJwt();
    },
  };
}
