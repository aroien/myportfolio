"use client";

import { useEffect } from "react";

// Shown when an admin page fails to load, most often because MongoDB can't be
// reached (wrong MONGODB_URI password, or the IP isn't allowed in Atlas).
export default function AdminError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-red-300 bg-red-50 p-6 text-red-900">
      <h1 className="font-display text-xl font-semibold">This page couldn&apos;t load</h1>
      <p className="mt-2 text-sm text-red-800">
        This is usually a database connection problem. Check that <code className="rounded bg-red-100 px-1.5 py-0.5">MONGODB_URI</code> has the right
        username and password, and that your IP (or <code className="rounded bg-red-100 px-1.5 py-0.5">0.0.0.0/0</code> for Vercel) is allowed under Atlas → Network Access.
      </p>
      {process.env.NODE_ENV !== "production" && (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-red-100 p-3 text-xs">{error.message}</pre>
      )}
      {error.digest && <p className="mt-2 text-xs text-red-700">Error ID: {error.digest}</p>}
      <button onClick={retry} className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
        Try again
      </button>
    </div>
  );
}
