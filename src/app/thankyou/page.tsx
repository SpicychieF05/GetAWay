import Link from "next/link";
import { CheckCircle2, Mail, Phone, ExternalLink } from "lucide-react";
import { Brand } from "@/components/Brand";

const APP_VERSION = "1.0.0";

const DEVELOPERS = [
  {
    name: "Chirantan Mallick",
    email: "mallickchirantan@gmail.com",
    phone: "+91 83274 38929",
    linkedin: "https://www.linkedin.com/in/chirantan-mallick",
  },
  {
    name: "Sahin Sultan",
    email: "sahinsultan095@gmail.com",
    phone: "+91 98327 62877",
    linkedin: "https://www.linkedin.com/in/sahin-sultan-917b50331/",
  },
];

// Contact info shown in the "About" section (primary dev)
const CONTACT = DEVELOPERS[0];

export default function ThankYouPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-5 py-8 sm:p-10">
      <Brand />
      <section className="panel space-y-4 p-6 sm:p-10">
        <CheckCircle2 size={32} className="text-primary" />
        <h1 className="page-title">Your interview has ended</h1>
        <p className="text-base leading-6 text-muted-foreground">
          Thank you for your time. You can close this tab and check your email for updates from the
          recruiter.
        </p>
      </section>
      <section>
        <h2 className="section-title">
          About GetAWay{" "}
          <span className="ml-2 font-mono text-xs text-muted-foreground">v{APP_VERSION}</span>
        </h2>
        <p className="description">
          GetAWay brings video interviews, session monitoring and reports together in the browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <a
            className="flex items-center gap-2 hover:text-primary"
            href={`mailto:${CONTACT.email}`}
          >
            <Mail size={16} />
            Contact
          </a>
          <a
            className="flex items-center gap-2 hover:text-primary"
            href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}
          >
            <Phone size={16} />
            Support
          </a>
        </div>
      </section>
      <section className="border-t pt-6">
        <h2 className="section-title">Developed by</h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {DEVELOPERS.map((dev) => (
            <div key={dev.email} className="space-y-1">
              <h3 className="font-medium">{dev.name}</h3>
              <a
                className="block text-muted-foreground hover:text-foreground"
                href={`mailto:${dev.email}`}
              >
                {dev.email}
              </a>
              <a
                className="block text-muted-foreground hover:text-foreground"
                href={`tel:${dev.phone.replace(/\s/g, "")}`}
              >
                {dev.phone}
              </a>
              <Link
                href={dev.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 pt-2 text-primary hover:underline"
              >
                LinkedIn <ExternalLink size={16} />
              </Link>
            </div>
          ))}
        </div>
      </section>
      <footer className="text-xs text-muted-foreground">
        © {new Date().getFullYear()} GetAWay · All rights reserved
      </footer>
    </main>
  );
}
