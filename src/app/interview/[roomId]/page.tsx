import { Lobby } from "@/components/rooms/Lobby";

const title = "Your GetAWay interview invitation";
const description =
  "Join a private video interview in your browser. Open your invitation to see the room details.";
export const metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  metadataBase: new URL("https://getawaybeta.vercel.app"),
  openGraph: {
    title,
    description,
    type: "website",
    images: [
      {
        url: "/interview/opengraph-image",
        width: 1200,
        height: 630,
        alt: "GetAWay private interview invitation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/interview/opengraph-image"],
  },
};

export default async function InterviewPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <Lobby key={roomId} id={roomId} />;
}
