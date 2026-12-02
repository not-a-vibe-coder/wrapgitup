"use client";

import Lenis from "lenis";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type MouseEvent } from "react";
import { createGiftScene, type GiftController, type ThemeName } from "./giftScene";
import "./landing.css";

const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const FIRST_YEAR = 2008;
const SMALL_QUERY = "(max-width: 819px), (max-aspect-ratio: 4/5)";
const PHRASE = 'git commit -m "wrap it up" — ';
const BUILD_YEAR = 2026;
const noop = () => () => {};
/** Current year on the client; a fixed fallback during prerender (Cache Components forbids new Date() there). */
const useThisYear = () => useSyncExternalStore(noop, () => new Date().getFullYear(), () => BUILD_YEAR);

const Arrow = ({ dir }: { dir: "l" | "r" }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d={dir === "l" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Lock = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <rect x="3" y="7" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);
const Globe = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M2 8h12M8 2c2 2.2 2 9.8 0 12M8 2c-2 2.2-2 9.8 0 12" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

export function Landing() {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const ribbonText = useRef<SVGTextPathElement>(null);
  const ctrl = useRef<GiftController | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const dragX = useRef<number | null>(null);

  const thisYear = useThisYear();
  const [picked, setYear] = useState<number | null>(null);
  const year = picked ?? thisYear;
  const [mode, setMode] = useState<"public" | "private">("public");
  const [theme, setTheme] = useState<ThemeName>("dusk");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Sign-in problems come back as /?connect=<reason>.
  const reason = useSyncExternalStore(noop, () => new URLSearchParams(window.location.search).get("connect"), () => null);
  const [dismissed, setDismissed] = useState(false);
  const notice =
    reason && !dismissed
      ? ({
          not_configured:
            "Private repos aren't switched on yet: the GitHub App keys are missing on the server. You can still unwrap any public profile by username.",
          denied: "GitHub sign-in was cancelled, so nothing was shared.",
        }[reason] ?? "GitHub sign-in didn't finish. Try connecting again.")
      : null;
  const dismissNotice = () => {
    setDismissed(true);
    window.history.replaceState(null, "", "/");
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia(SMALL_QUERY);
    const root = document.documentElement;
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".lp-sec"));

    let scene: GiftController | null = null;
    try {
      scene = createGiftScene(canvas.current!, { reducedMotion: reduce, isSmall: () => small.matches });
    } catch {
      // No WebGL: the page still works, just without the gift.
    }
    ctrl.current = scene;

    const l = reduce ? null : new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, autoRaf: false });
    lenis.current = l;

    // Ribbon marquee along the curve.
    let phraseLen = 0;
    let offset = 0;
    document.fonts.ready.then(() => {
      const tp = ribbonText.current;
      if (tp) phraseLen = (tp.parentElement as unknown as SVGTextContentElement).getComputedTextLength() / 5;
    });

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      l?.raf(now);
      const y = l ? l.scroll : window.scrollY;
      scene?.setScroll(y, sections.map((s) => s.offsetTop), window.innerHeight);
      if (!reduce && phraseLen > 0 && ribbonText.current) {
        offset = (offset - 70 * dt) % phraseLen;
        ribbonText.current.setAttribute("startOffset", `${offset}`);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Section copy reveals once 45% visible.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.45 },
    );
    document.querySelectorAll(".lp-copy").forEach((el) => io.observe(el));

    // Opening sequence, once the scene is ready (failsafe after 6s).
    let started = false;
    const timers: number[] = [];
    const intro = () => {
      if (started) return;
      started = true;
      const h = hero.current!;
      if (reduce) {
        h.classList.remove("stagefade");
        return;
      }
      const ease = "cubic-bezier(.22,1,.36,1)";
      h.animate([{ opacity: 0, filter: "blur(24px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: 480, easing: "ease-out", fill: "forwards" })
        .finished.then(() => h.classList.remove("stagefade"))
        .catch(() => undefined);
      timers.push(window.setTimeout(() => scene?.startIntro(), 300));
      const fade = (sel: string, delay: number) =>
        h.querySelectorAll<HTMLElement>(sel).forEach((el) =>
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay, easing: "ease-out", fill: "forwards" }),
        );
      fade(".lp-fade", 350);
      h.querySelectorAll<HTMLElement>(".lp-chip").forEach((el, i) => {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 700 + i * 40, fill: "forwards" });
        el.animate([{ scale: 0.6 }, { scale: 1 }], { duration: 550, delay: 700 + i * 40, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" });
      });
      const u = parseFloat(getComputedStyle(h.closest(".lp")!).getPropertyValue("--u")) || 1;
      const slide = (sel: string, delay: number) =>
        h.querySelectorAll<HTMLElement>(sel).forEach((el) =>
          el.animate([{ opacity: 0, translate: `0 ${40 * u}px` }, { opacity: 1, translate: "0 0" }], { duration: 500, delay, easing: ease, fill: "forwards" }),
        );
      slide(".lp-year", 1150);
      slide(".lp-stepper", 1250);
    };
    (scene?.ready ?? Promise.resolve()).then(intro);
    timers.push(window.setTimeout(intro, 6000));

    root.style.scrollBehavior = "auto";
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      io.disconnect();
      l?.destroy();
      scene?.dispose();
    };
  }, []);

  useEffect(() => ctrl.current?.setTheme(theme), [theme]);

  function jump(e: MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView();
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const login = name.trim().replace(/^@/, "");
    if (!login) return setError("Enter a GitHub username.");
    if (!USERNAME.test(login)) return setError("Usernames use letters, numbers and single hyphens.");
    setError(null);
    router.push(`/wrap/${encodeURIComponent(login)}${year !== thisYear ? `?year=${year}` : ""}`);
  }

  const connectHref = `/api/github/login${year !== thisYear ? `?year=${year}` : ""}`;

  return (
    <div className="lp">
      <canvas ref={canvas} className="lp-gl" aria-hidden />
      <div className="lp-grain" aria-hidden />

      {/* ---------------- hero ---------------- */}
      <section id="hero" ref={hero} className="lp-sec lp-hero stagefade">
        <nav className="lp-nav lp-intro lp-fade" aria-label="Main">
          <a href="#hero" onClick={(e) => jump(e, "hero")} className="lp-logo">
            wrapgitup
            <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden>
              <path d="M2 11 C60 3 120 2 198 6 C140 5 70 7 6 13 Z" fill="currentColor" />
            </svg>
          </a>
          <div className="lp-navmid">
            <a href="#s2" onClick={(e) => jump(e, "s2")} className="lp-pill lp-pill-light">
              <span className="lp-lg">How it works</span>
              <span className="lp-sm">How</span>
            </a>
            <Link href="/wrap/demo?private=1" className="lp-pill lp-pill-glass">
              Demo
            </Link>
          </div>
          <div className="lp-navright">
            <a href={connectHref} className="lp-pill lp-pill-light">
              <span className="lp-lg">Connect GitHub</span>
              <span className="lp-sm">Connect</span>
            </a>
            <a href={connectHref} className="lp-circle lp-pill-glass" aria-label="Connect GitHub to include private repos">
              <Lock />
            </a>
          </div>
        </nav>

        {notice && (
          <div role="status" className="lp-notice">
            <p>{notice}</p>
            <button onClick={dismissNotice} aria-label="Dismiss">
              &times;
            </button>
          </div>
        )}

        <h1 className="lp-h1 lp-intro lp-fade">
          Your year
          <br />
          unwrapped.
        </h1>

        <div className="lp-chip lp-c1 lp-intro" aria-hidden>
          <small>lines shipped</small>
          <b className="mono" style={{ color: "#5cf2a8" }}>+184,220</b>
        </div>
        <div className="lp-chip lp-c2 lp-intro" aria-hidden>
          <small>longest streak</small>
          <b>19 days</b>
        </div>
        <div className="lp-chip lp-c3 lp-intro" aria-hidden>
          <small>private work</small>
          <b>63%</b>
        </div>
        <div className="lp-chip lp-c4 lp-intro" aria-hidden>
          <small>peak hour</small>
          <b>11 PM</b>
        </div>

        <svg className="lp-ring lp-intro lp-fade" viewBox="0 0 900 130" aria-hidden>
          <ellipse cx="450" cy="65" rx="447" ry="62" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        </svg>
        <button
          className="lp-handle lp-intro lp-fade"
          aria-label="Drag to spin the gift"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragX.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (dragX.current === null) return;
            ctrl.current?.drag(e.clientX - dragX.current);
            dragX.current = e.clientX;
          }}
          onPointerUp={() => (dragX.current = null)}
          onPointerCancel={() => (dragX.current = null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") ctrl.current?.nudge(-1);
            if (e.key === "ArrowRight") ctrl.current?.nudge(1);
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden>
            <path d="M7.5 5.5 3 10l4.5 4.5zM12.5 5.5 17 10l-4.5 4.5z" fill="currentColor" />
          </svg>
        </button>

        <div className="lp-abs lp-thumbs lp-intro lp-fade" role="group" aria-label="Gift colours">
          {(
            [
              ["dusk", "radial-gradient(60% 60% at 30% 30%, #ff5fa2, transparent 70%), radial-gradient(70% 70% at 70% 70%, #ffb547, transparent 70%), #7c5cff"],
              ["tide", "radial-gradient(60% 60% at 30% 30%, #5cf2a8, transparent 70%), radial-gradient(70% 70% at 70% 70%, #7c5cff, transparent 70%), #3fd4e8"],
            ] as const
          ).map(([t, bg]) => (
            <button key={t} className="lp-thumb" aria-pressed={theme === t} aria-label={`${t} colours`} onClick={() => setTheme(t)}>
              <span style={{ background: bg }} />
            </button>
          ))}
        </div>
        <p className="lp-abs lp-note lp-intro lp-fade">
          <span className="lp-lg">Private repos are read-only and opt-in. Stats are worked out on the fly, and your code is never stored.</span>
          <span className="lp-sm">Read-only and opt-in. Your code is never stored.</span>
        </p>

        <div className="lp-abs lp-year glass-type lp-intro" aria-live="polite">
          {year}
        </div>
        <div className="lp-abs lp-stepper lp-intro" role="group" aria-label="Year to unwrap">
          <button onClick={() => setYear(Math.max(FIRST_YEAR, year - 1))} disabled={year <= FIRST_YEAR} aria-label="Previous year">
            &minus;
          </button>
          <span>year</span>
          <button onClick={() => setYear(Math.min(thisYear, year + 1))} disabled={year >= thisYear} aria-label="Next year">
            +
          </button>
        </div>

        <div className="lp-abs lp-arrows lp-intro lp-fade">
          <button className="lp-circle lp-arrow-o" onClick={() => ctrl.current?.nudge(-1)} aria-label="Turn the gift left">
            <Arrow dir="l" />
          </button>
          <button className="lp-circle lp-arrow-f" onClick={() => ctrl.current?.nudge(1)} aria-label="Turn the gift right">
            <Arrow dir="r" />
          </button>
        </div>

        <div className="lp-abs lp-modes lp-intro lp-fade" role="group" aria-label="What to include">
          <button className="lp-mode" aria-pressed={mode === "public"} onClick={() => setMode("public")}>
            <Globe /> Public
          </button>
          <button className="lp-mode" aria-pressed={mode === "private"} onClick={() => setMode("private")}>
            <Lock /> Private too
          </button>
        </div>

        <div className="lp-abs lp-cta lp-intro lp-fade">
          {mode === "public" ? (
            <form className="lp-form" onSubmit={submit}>
              {error && (
                <span role="alert" className="lp-err">
                  {error}
                </span>
              )}
              <span aria-hidden>@</span>
              <label htmlFor="lp-user" className="sr-only">
                GitHub username
              </label>
              <input
                id="lp-user"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="github username"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              <button type="submit">Unwrap</button>
            </form>
          ) : (
            <a href={connectHref} className="lp-connect">
              Connect GitHub and unwrap
            </a>
          )}
        </div>
      </section>

      {/* ---------------- section 2 ---------------- */}
      <section id="s2" className="lp-sec lp-s2">
        <svg className="lp-ribbon" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden>
          <path id="lp-ribbon-path" d="M-260 70 C 120 30, 380 210, 760 190 S 1300 40, 1700 70" fill="none" stroke="#f1eeff" strokeWidth="150" />
          <text dy="24">
            <textPath ref={ribbonText} href="#lp-ribbon-path">
              {PHRASE.repeat(5)}
            </textPath>
          </text>
        </svg>
        <div className="lp-copy lp-copy-2">
          <h2 className="lp-rv">
            Most of your
            <br />
            year is behind
            <br />
            the frost.
          </h2>
          <p className="lp-rv">
            Public wraps only see public repos. Connect GitHub and wrapgitup counts the work you do at your job and on
            side projects too, with every private repo name hidden until you choose to show it.
          </p>
          <a href={connectHref} className="lp-pill lp-pill-light lp-rv">
            Connect GitHub
          </a>
        </div>
      </section>

      {/* ---------------- section 3 ---------------- */}
      <section id="s3" className="lp-sec lp-s3">
        <div className="lp-copy lp-copy-3">
          <h2 className="lp-rv">
            A story,
            <br />
            not a stats page.
          </h2>
          <p className="lp-rv">
            Your streak, your best month, the hour you ship most and the diff on your whole year. One slide at a time,
            each one clearing into focus.
          </p>
          <Link href="/wrap/demo?private=1" className="lp-pill lp-pill-light lp-rv">
            Watch the demo
          </Link>
        </div>
        <svg className="lp-wave" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden>
          <path d="M-80 150 C 140 60, 330 40, 560 110 S 980 250, 1180 170 S 1420 40, 1540 80" fill="none" stroke="#f1eeff" strokeWidth="130" strokeLinecap="round" />
        </svg>
      </section>

      {/* ---------------- section 4 ---------------- */}
      <section id="s4" className="lp-sec lp-s4">
        <div className="lp-copy lp-copy-4">
          <h2 className="lp-rv">
            Made to be
            <br />
            shared. Private
            <br />
            names stay hidden.
          </h2>
          <p className="lp-rv">
            Finish with a card in two styles and four colours, ready to post. Private repo names are frosted on it unless
            you switch them on.
          </p>
          <a href="#hero" onClick={(e) => jump(e, "hero")} className="lp-pill lp-pill-light lp-rv">
            Unwrap yours
          </a>
        </div>
        <footer className="lp-foot">
          <span>wrapgitup &copy; {thisYear}</span>
          <span>Not affiliated with GitHub.</span>
        </footer>
      </section>
    </div>
  );
}
