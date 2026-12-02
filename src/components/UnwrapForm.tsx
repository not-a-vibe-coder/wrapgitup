"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function UnwrapForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const name = value.trim().replace(/^@/, "");
    if (!name) return setError("Enter a GitHub username to unwrap.");
    if (!USERNAME.test(name)) return setError("GitHub usernames use letters, numbers and single hyphens.");
    setError(null);
    router.push(`/wrap/${encodeURIComponent(name)}`);
  }

  return (
    <div className="w-full max-w-xl">
      <form onSubmit={submit} className="glass-strong flex items-center gap-2 rounded-full p-1.5 pl-5">
        <span className="font-mono text-frost-faint" aria-hidden>
          @
        </span>
        <label htmlFor="username" className="sr-only">
          GitHub username
        </label>
        <input
          id="username"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="github username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? "username-error" : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 font-mono text-[15px] text-frost placeholder:text-frost-faint focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-frost px-6 py-3 text-[15px] font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          Unwrap
        </button>
      </form>
      {error && (
        <p id="username-error" role="alert" className="mt-3 pl-5 text-sm text-rose">
          {error}
        </p>
      )}
    </div>
  );
}
