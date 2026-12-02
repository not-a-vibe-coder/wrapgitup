import Link from "next/link";
import { Atmosphere } from "@/components/Atmosphere";
import { FrostGraph } from "@/components/FrostGraph";
import { UnwrapForm } from "@/components/UnwrapForm";

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

const STEPS = [
  {
    title: "Install the GitHub App",
    body: "Pick all your repos or only some. Access is read-only, so wrapgitup can never push, delete or change anything.",
  },
  {
    title: "We read the history, not the code",
    body: "Commit counts, timestamps, languages and line totals. Stats are computed on the fly and your code is never stored.",
  },
  {
    title: "You decide what's shown",
    body: "Private repo names stay frosted on your card until you choose to reveal them. Remove access any time from GitHub settings.",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <Atmosphere palette="dusk" intensity={0.6} fixed />

      <div className="relative mx-auto flex max-w-6xl flex-col px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <Link href="/" className="text-lg font-bold tracking-tight">
            wrapgitup
          </Link>
          <nav className="flex items-center gap-5 text-sm text-frost-dim">
            <a href="#private" className="hover:text-frost">
              How private access works
            </a>
            <Link href="/wrap/demo?private=1" className="hidden hover:text-frost sm:inline">
              See a demo
            </Link>
          </nav>
        </header>

        <section className="pt-14 pb-12 sm:pt-24">
          <h1 className="max-w-[14ch] text-[clamp(3rem,8.4vw,7.25rem)] leading-[0.9] font-bold tracking-[-0.045em]">
            Your 2026 in code, including the repos nobody sees.
          </h1>
          <p className="mt-7 max-w-[52ch] text-lg leading-relaxed text-frost-dim">
            Type a username to unwrap your public year. Connect GitHub to add your private repos too. It&rsquo;s
            read-only, and we never store your code.
          </p>

          <div className="mt-10 flex flex-col gap-4">
            <UnwrapForm />
            <a
              href="/api/github/install"
              className="glass inline-flex w-fit items-center gap-2.5 rounded-full px-5 py-3 text-[15px] font-medium transition-colors hover:bg-white/10"
            >
              <LockIcon />
              Connect GitHub to include private repos
            </a>
          </div>
        </section>

        <section className="pb-24">
          <FrostGraph />
          <p className="mt-4 max-w-[60ch] text-sm text-frost-faint">
            Public tools only see what&rsquo;s outside the frost. Most of a working developer&rsquo;s year is behind it.
          </p>
        </section>

        <section id="private" className="scroll-mt-10 border-t border-white/10 py-20">
          <h2 className="max-w-[20ch] text-4xl font-bold tracking-[-0.03em] sm:text-5xl">How private access works</h2>
          <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="font-mono text-sm text-cyan">{i + 1}</span>
                <h3 className="mt-3 text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-frost-dim">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-8 text-sm text-frost-faint">
          <span>wrapgitup &copy; 2026</span>
          <span>Not affiliated with GitHub.</span>
        </footer>
      </div>
    </main>
  );
}
