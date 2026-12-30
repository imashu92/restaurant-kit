import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-display text-6xl text-primary">404</p>
      <h1 className="font-display text-2xl">This page isn't on the menu</h1>
      <Link href="/" className="btn-primary">
        Back to the menu
      </Link>
    </main>
  );
}
