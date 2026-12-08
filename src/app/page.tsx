"use client";
import { redirect } from "next/navigation";
import { useAccount } from "@/components/account/AccountGate";
export default function Home() {
  const account = useAccount();
  redirect(account?.profile.role === "candidate" ? "/candidate" : "/recruiter/overview");
}
