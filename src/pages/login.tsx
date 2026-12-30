import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "../staff/login-form";
import { RESTAURANT } from "@brand/config";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only allow same-site staff paths to avoid open redirects.
  const safeNext =
    next && /^\/(owner|admin)(\/[\w-]*)*$/.test(next) ? next : "/owner";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <p className="font-display text-3xl font-semibold text-primary">
          {RESTAURANT.name}
        </p>
        <p className="text-sm text-muted">Staff area</p>
      </div>
      <LoginForm next={safeNext} />
      <Link href="/" className="text-center text-sm text-muted hover:underline">
        ← Back to the customer site
      </Link>
    </main>
  );
}
