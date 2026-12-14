import { ImageResponse } from "next/og";

export const alt = "GetAWay private interview invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        background: "#111615",
        color: "#f8f6ed",
        padding: 74,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 630 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 48, letterSpacing: -2 }}>
          <svg
            width="60"
            height="60"
            viewBox="0 0 32 32"
            fill="none"
            stroke="#61e2c0"
            strokeWidth="3.2"
            strokeLinecap="round"
          >
            <path d="M12 3H7a4 4 0 0 0-4 4v5m17 17h5a4 4 0 0 0 4-4v-5" />
            <path d="M23 11a8.5 8.5 0 1 0 .5 9v-4h-7" />
          </svg>
          <span style={{ marginLeft: 16 }}>GetAWay</span>
        </div>
        <div style={{ display: "flex", marginTop: 68, fontSize: 92, letterSpacing: -5 }}>
          You’re invited.
        </div>
        <div style={{ display: "flex", fontSize: 44, color: "#61e2c0", marginTop: 20 }}>
          Join a private interview
        </div>
        <div style={{ display: "flex", fontSize: 30, marginTop: 50, color: "#c4c9c8" }}>
          Video calls in your browser
        </div>
      </div>
      <svg
        width="440"
        height="460"
        viewBox="0 0 440 460"
        stroke="#151722"
        strokeWidth="8"
        strokeLinejoin="round"
      >
        <circle cx="222" cy="233" r="204" fill="#cbbfff" />
        <g transform="rotate(-10 160 160)">
          <rect x="26" y="59" width="256" height="220" rx="32" fill="#61e2c0" />
          <circle cx="154" cy="137" r="38" fill="#171726" />
          <path d="M78 242Q154 128 230 242Z" fill="#171726" />
        </g>
        <g transform="rotate(9 295 294)">
          <rect x="165" y="208" width="248" height="184" rx="34" fill="#ffcf87" />
          <rect x="220" y="264" width="92" height="74" rx="15" fill="#171726" />
          <path d="M312 293L358 267V336L312 311Z" fill="#171726" />
        </g>
        <path d="M345 32L360 81L409 96L360 111L345 160L330 111L281 96L330 81Z" fill="#fff6db" />
      </svg>
    </div>,
    size,
  );
}
