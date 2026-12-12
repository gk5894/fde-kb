"use client";
import Link from "next/link";
import { useUserData } from "@/lib/userdata";

export function AccountButton() {
  const { user, ready } = useUserData();
  if (!ready) return <span style={{ width: 72 }} />;
  return (
    <Link href="/account" className="btn btn-sm">
      {user ? "Account" : "Sign in"}
    </Link>
  );
}
