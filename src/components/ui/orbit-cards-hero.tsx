// Adapted from "Orbit Hero" by @floodesign (21st.dev). The desktop design is a fixed 1440x981 stage scaled to
// fit; below 1200px the same elements flow in a column and only the portrait + card ring are scaled.
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, FileText, Play } from "lucide-react";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "./orbit-cards-hero.css";

/** One piece of work on the ring. Cards share a size and are spaced evenly, in the order given. */
export type OrbitPanel = { title: string; kind: string; image: string; href: string };

export interface OrbitHeroProps {
  brand: string;
  nav: { label: string; href: string; active?: boolean; onClick?: () => void }[];
  navCta: { label: string; href: string };
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  primaryCta: { label: string; href: string; text: string };
  secondaryCta: { label: string; href: string; text: string };
  portrait: { src: string; alt: string };
  panels: OrbitPanel[];
  leftCard: ReactNode;
  rightCard: ReactNode;
  photoCard: { src: string; alt: string };
  badge: string;
  noteLeft: string;
  noteRight: string;
  /** Seconds for one full turn of the card ring. */
  ringSeconds?: number;
}

const R = 339;
const MAX_STEP = 3.4;
const ARC = 31;
const HEIGHT = 146;
const TOP = -4;

const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {});

/**
 * In-page links: some sections only mount once scrolled near, so walk towards them until they exist. Sections
 * above the target can also mount mid-scroll and push it down, so re-aim until the page has really arrived.
 */
const jump = (id: string) => {
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"];
  let timer = 0;
  let tries = 0;
  let last = Infinity;
  let still = 0;
  let lastY = NaN;
  // the visitor taking over ends it
  const stop = () => {
    window.clearTimeout(timer);
    inputs.forEach((type) => window.removeEventListener(type, stop));
  };
  const step = () => {
    const target = document.getElementById(id);
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY;
      // tolerance: the sections' parallax nudges them by a few pixels
      const moved = Math.abs(top - last) > 50;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const arrived = Math.abs(target.getBoundingClientRect().top) < 150 || atEnd;
      if (!moved && arrived) still += 1;
      else {
        still = 0;
        // a scroll still on its way is left alone, or it would restart over and over
        if (moved || window.scrollY === lastY) target.scrollIntoView({ behavior: "smooth" });
      }
      last = top;
      lastY = window.scrollY;
    } else {
      // Events sits above the videos and Print below them; on phones videos is too tall for one stop to reach both
      document.getElementById("videos")?.scrollIntoView({ block: tries % 2 ? "end" : "start", behavior: "instant" });
    }
    if (still >= 5 || ++tries > 25) return stop();
    timer = window.setTimeout(step, target ? 400 : 150);
  };
  inputs.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  step();
};

/** Each card is cut into thin vertical strips placed on a cylinder, so it bends around the portrait. */
function Panel({ panel, at, onFocus }: { panel: OrbitPanel; at: number; onFocus: () => void }) {
  const n = Math.ceil(ARC / MAX_STEP);
  const step = ARC / n;
  const rad = Math.PI / 180;
  const width = R * ARC * rad;
  const slice = width / n;
  const chord = 2 * R * Math.sin((step * rad) / 2) + 1.2;

  return (
    <a
      className="pnl"
      data-at={at}
      href={panel.href}
      aria-label={`${panel.title}, ${panel.kind}`}
      draggable={false}
      // keyboard only: turning the ring on a mouse press would move the card out from under the click
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && onFocus()}
      onClick={(event) => {
        if (!panel.href.startsWith("#")) return;
        event.preventDefault();
        jump(panel.href.slice(1));
      }}
      {...external(panel.href)}
    >
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="st"
          style={{
            width: chord,
            height: HEIGHT,
            left: -chord / 2,
            top: TOP,
            transform: `rotateY(${at - ARC / 2 + step * (i + 0.5)}deg) translateZ(${R * Math.cos((step * rad) / 2)}px)`,
          }}
        >
          <span style={{ position: "absolute", top: 0, left: -(i * slice) - (chord - slice) / 2 }}>
            <span className="pn" style={{ width, height: HEIGHT }}>
              <img src={panel.image} alt="" decoding="async" draggable={false} />
              <b>{panel.title}</b>
              <small>{panel.kind}</small>
            </span>
          </span>
        </span>
      ))}
    </a>
  );
}

export function OrbitHero({
  brand,
  nav,
  navCta,
  titleLine1,
  titleLine2,
  subtitle,
  primaryCta,
  secondaryCta,
  portrait,
  panels,
  leftCard,
  rightCard,
  photoCard,
  badge,
  noteLeft,
  noteRight,
  ringSeconds = 46,
}: OrbitHeroProps) {
  const root = useRef<HTMLElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const paused = useRef(false);
  const redraw = useRef<(value: number) => void>(() => {});

  useLayoutEffect(() => {
    const el = root.current!;
    const fit = () => {
      const w = el.clientWidth;
      // Fit the width, but don't grow much taller than the screen on wide displays.
      const s = Math.min(w / 1440, Math.max(window.innerHeight / 981, 0.85));
      el.style.setProperty("--oh-s", String(s));
      el.style.setProperty("--oh-m", String(Math.min(w / 760, 1)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  // Turn the ring. It pauses while the hero is off screen and stays still for reduced-motion users.
  useEffect(() => {
    const spin = spinRef.current!;
    const faces = Array.from(spin.querySelectorAll<HTMLElement>(".pnl"));
    const place = (value: number) => {
      angle.current = value;
      spin.style.transform = `rotateY(${value.toFixed(2)}deg)`;
      faces.forEach((face) => {
        face.classList.toggle("bk", Math.cos(((Number(face.dataset.at) + value) * Math.PI) / 180) < 0.3);
      });
    };
    redraw.current = place;
    place(angle.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last && !paused.current) place((angle.current + ((now - last) / 1000) * (360 / ringSeconds)) % 360);
      last = now;
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    io.observe(root.current!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ringSeconds, panels]);

  return (
    <section ref={root} className="oh">
      <div className="oh-frame">
        <div className="oh-stage">
          <p className="abs logo in-nav">{brand}</p>
          <nav className="abs menu in-nav" aria-label="Sections">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(event) => {
                  item.onClick?.();
                  if (!item.href.startsWith("#")) return;
                  event.preventDefault();
                  jump(item.href.slice(1));
                }}
                className={item.active ? "on" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          {/* a floating icon button on phones */}
          <a className="abs app in-nav" href={navCta.href} aria-label={navCta.label} data-sr-skip {...external(navCta.href)}>
            <span>{navCta.label}</span> <ArrowUpRight className="arr" />
            <FileText className="fab" />
          </a>

          <h1 className="abs h1">
            <span className="l1">{titleLine1}</span> <span className="l2">{titleLine2}</span>
          </h1>
          <p className="abs sub">{subtitle}</p>
          <svg className="abs lines" viewBox="0 0 1440 981" aria-hidden="true">
            <path className="base" style={{ "--len": "210" } as CSSProperties} d="M206 432C206 520 236 586 300 592" />
            <path className="base" style={{ "--len": "150" } as CSSProperties} d="M1226 500C1224 560 1196 590 1142 596" />
            <path className="pulse" d="M206 432C206 520 236 586 300 592" />
            <path className="pulse r" d="M1226 500C1224 560 1196 590 1142 596" />
          </svg>

          <div className="scene-box">
            <div className="scene">
              <div className="world">
                <img className="man" src={portrait.src} alt={portrait.alt} decoding="async" />
                <nav
                  className="ringwrap"
                  aria-label="Selected work"
                  data-sr-skip
                  onPointerEnter={() => (paused.current = true)}
                  onPointerLeave={() => (paused.current = false)}
                  // keyboard focus only, or a tap would leave the ring frozen on touch screens
                  onFocus={(event) => (paused.current = event.target.matches(":focus-visible"))}
                  onBlur={() => (paused.current = false)}
                >
                  <div className="orb">
                    <div className="path" aria-hidden="true" />
                    <div className="spin" ref={spinRef}>
                      {panels.map((panel, i) => (
                        <Panel
                          key={panel.title}
                          panel={panel}
                          at={(i * 360) / panels.length}
                          // keyboard users get the focused card turned to the front
                          onFocus={() => redraw.current((360 - (i * 360) / panels.length) % 360)}
                        />
                      ))}
                    </div>
                  </div>
                </nav>
              </div>
            </div>
          </div>

          <div className="cards">
            <a className="card cardA go" href={primaryCta.href} {...external(primaryCta.href)}>
              <span className="ico">
                <ArrowRight />
              </span>
              <h4>{primaryCta.label}</h4>
              <p>{primaryCta.text}</p>
            </a>
            <a className="card cardB watch" href={secondaryCta.href} {...external(secondaryCta.href)}>
              <span className="ico">
                <Play fill="currentColor" />
              </span>
              <h4>{secondaryCta.label}</h4>
              <p>{secondaryCta.text}</p>
            </a>
            <div className="card cardL">
              <div className="float">{leftCard}</div>
            </div>
            <div className="card cardR">
              <div className="float">{rightCard}</div>
            </div>
            <figure className="card cardP">
              <img src={photoCard.src} alt={photoCard.alt} decoding="async" />
            </figure>
          </div>

          <div className="abs badge" aria-hidden="true">
            <svg className="spinner" viewBox="0 0 90 90">
              <defs>
                <path id="oh-circ" d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" />
              </defs>
              <text>
                <textPath href="#oh-circ" textLength="222">
                  {badge}
                </textPath>
              </text>
            </svg>
            <svg className="star" viewBox="-15 -15 30 30">
              <path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" />
            </svg>
          </div>

          <span className="abs tl-line corner" />
          <p className="abs note-l corner">{noteLeft}</p>
          <span className="abs br-line corner" />
          <p className="abs note-r corner">{noteRight}</p>
        </div>
      </div>
    </section>
  );
}
