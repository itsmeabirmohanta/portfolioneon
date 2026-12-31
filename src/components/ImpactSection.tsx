import {
  animate,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Code2,
  MapPin,
  Mic,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import SectionTitle from "@/components/SectionTitle";
import {
  impactProject,
  type ImpactProject,
  type ImpactRole,
  type ImpactStat,
  type Workshop,
} from "@/data/impact";
import { useIsMobile } from "@/hooks/use-mobile";
import { fetchImpact, normalizeImpact } from "@/lib/portfolio-api";

const motionEase = [0.22, 1, 0.36, 1] as const;

const reveal = {
  hidden: { opacity: 0, y: 26 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, delay: i * 0.09, ease: motionEase },
  }),
};

/**
 * Slides are laid edge to edge with no gap: the collages continue from one slide into the next,
 * so a gap would break the picture. Order is exactly the numbering of the files.
 *
 * Navigation: arrows, keyboard (arrows, Home, End), mouse drag, clickable segments, a live "03 / 06"
 * counter, and the arrows roll over into the previous / next workshop at either end.
 */
const pad = (n: number) => String(n).padStart(2, "0");

const WorkshopStrip = ({ workshops }: { workshops: Workshop[] }) => {
  const [activeRaw, setActive] = useState(0);
  // the list can change when the database row is edited, so never trust a stale index
  const active = Math.min(activeRaw, workshops.length - 1);
  const workshop = workshops[active];
  const total = workshop.slides.length;
  const scroller = useRef<HTMLDivElement | null>(null);
  const [range, setRange] = useState({ first: 0, last: 0 });
  const [dragging, setDragging] = useState(false);
  const pendingEnd = useRef(false);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const slideWidth = () =>
    scroller.current?.firstElementChild?.getBoundingClientRect().width ?? 1;

  // Which slides are on screen (a slide counts once at least half of it shows). On wide screens several show at once, so the strip can't always put
  // slide N on the left edge: the counter and segments track the visible range instead.
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const w = slideWidth();
    const atTrackEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;
    const first = Math.round(el.scrollLeft / w);
    const last = atTrackEnd
      ? total - 1
      : Math.floor((el.scrollLeft + el.clientWidth) / w - 0.5);
    setRange({
      first: Math.min(total - 1, Math.max(0, first)),
      last: Math.min(total - 1, Math.max(first, last)),
    });
  }, [total]);

  // new workshop: start at the first slide (or the last one when arriving backwards)
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: pendingEnd.current ? el.scrollWidth : 0 });
    pendingEnd.current = false;
    measure();
  }, [active, measure]);

  const goTo = (index: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({
      left: Math.min(index * slideWidth(), el.scrollWidth - el.clientWidth),
      behavior: "smooth",
    });
  };

  const changeWorkshop = (index: number, fromEnd = false) => {
    pendingEnd.current = fromEnd;
    setActive((index + workshops.length) % workshops.length);
  };

  const { first, last } = range;
  const atStart = first === 0;
  const atEnd = last === total - 1;
  const nextWorkshop = workshops[(active + 1) % workshops.length];
  const prevWorkshop =
    workshops[(active - 1 + workshops.length) % workshops.length];

  const prev = () => {
    if (atStart) changeWorkshop(active - 1, true);
    else goTo(first - 1);
  };
  const next = () => {
    if (atEnd) changeWorkshop(active + 1);
    else goTo(first + 1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowRight: next,
      ArrowLeft: prev,
      Home: () => goTo(0),
      End: () => goTo(total - 1),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  const onTabKeyDown = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const idx = (i + step + workshops.length) % workshops.length;
    changeWorkshop(idx);
    document.getElementById(`impact-tab-${workshops[idx].slug}`)?.focus();
  };

  // mouse drag (touch already scrolls natively)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = {
      x: e.clientX,
      left: e.currentTarget.scrollLeft,
      moved: false,
    };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) e.currentTarget.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setDragging(false);
    const el = scroller.current;
    if (el) goTo(Math.round(el.scrollLeft / slideWidth()));
  };

  return (
    <div className="mt-14 sm:mt-20">
      <motion.div
        variants={reveal}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          On the ground
        </p>
        <h3 className="font-display mt-2 text-[30px] font-medium leading-[1.05] tracking-[-0.025em] text-foreground sm:text-[42px] md:text-[50px]">
          Rooms I got to speak in
        </h3>
      </motion.div>

      {/* Workshop tabs */}
      <div
        role="tablist"
        aria-label="Workshops"
        className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]"
      >
        {workshops.map((w, i) => (
          <button
            key={w.slug}
            id={`impact-tab-${w.slug}`}
            role="tab"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() => changeWorkshop(i)}
            onKeyDown={(e) => onTabKeyDown(e, i)}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-semibold tracking-tight transition-colors sm:text-[13px] ${
              i === active
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-secondary/60 text-foreground/80 hover:border-foreground/30 hover:text-foreground"
            }`}
          >
            <span className="font-mono text-[10px] opacity-70">
              {pad(i + 1)}
            </span>
            {w.place}
            <span className="font-mono text-[10px] opacity-60">
              {w.slides.length}
            </span>
          </button>
        ))}
      </div>

      {/* Note + arrows */}
      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[13px] text-muted-foreground sm:text-[14px]">
            {workshop.note}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            aria-label={
              atStart
                ? `Previous workshop: ${prevWorkshop.place}`
                : "Previous slide"
            }
            onClick={prev}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground transition hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            aria-label={
              atEnd ? `Next workshop: ${nextWorkshop.place}` : "Next slide"
            }
            onClick={next}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground transition hover:bg-secondary"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Seamless strip */}
      <div
        ref={scroller}
        onScroll={measure}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${workshop.place} workshop slides. Use the arrow keys to move between slides.`}
        className={`mt-4 flex overflow-x-auto overflow-y-hidden rounded-[22px] border border-border bg-secondary shadow-[0_18px_40px_rgba(20,18,12,0.10)] outline-none focus-visible:ring-2 focus-visible:ring-accent [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          dragging
            ? "cursor-grabbing select-none"
            : "cursor-grab snap-x snap-mandatory"
        }`}
      >
        {workshop.slides.map((slide, i) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            loading={i < 2 ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            className="block aspect-[4/5] w-[86%] shrink-0 snap-start object-cover sm:w-[52%] lg:w-[36%]"
          />
        ))}
      </div>

      {/* Clickable segments */}
      <div
        className="mt-4 flex items-center gap-1.5"
        role="group"
        aria-label="Jump to slide"
      >
        {workshop.slides.map((slide, i) => (
          <button
            key={slide.src}
            aria-label={`Go to slide ${i + 1} of ${total}`}
            aria-current={i >= first && i <= last}
            onClick={() => goTo(i)}
            className="group flex h-6 flex-1 items-center"
          >
            <span
              className={`block h-[3px] w-full rounded-full transition-colors ${
                i >= first && i <= last
                  ? "bg-foreground"
                  : i < first
                    ? "bg-foreground/45"
                    : "bg-foreground/15 group-hover:bg-foreground/30"
              }`}
            />
          </button>
        ))}
      </div>

      {/* Up next */}
      <button
        onClick={() => changeWorkshop(active + 1)}
        className="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
      >
        Up next · {nextWorkshop.place} <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

/** Cursor-following spotlight, shared by the hero card and the role cards (mouse only). */
const trackPointer = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/** Role hues are picked for fills; as text on the light theme they need deepening. */
const ink = (hue: string) => `color-mix(in srgb, hsl(${hue}) 52%, #151515)`;

const PINK = "330 100% 65%";
const CYAN = "195 92% 66%";

/** Neutral white wash, used where the colour should stay quiet (the reach tiles). */
const wash = (alpha: number) => `rgba(21, 21, 21, ${alpha})`;

const STAT_ICONS = [MapPin, Users, Building2] as const;

const StatTile = ({ stat, index }: { stat: ImpactStat; index: number }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [shown, setShown] = useState(0);
  const Icon = STAT_ICONS[index % STAT_ICONS.length];

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(stat.value);
      return;
    }
    const controls = animate(0, stat.value, {
      duration: 1.8,
      delay: index * 0.12,
      ease: motionEase,
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, stat.value, index]);

  return (
    <div className="relative flex flex-row items-center gap-4 overflow-hidden rounded-2xl border border-border bg-secondary/60 p-3.5 backdrop-blur-md sm:flex-col sm:items-stretch sm:justify-between sm:gap-0 sm:p-5 lg:flex-row lg:items-center lg:justify-start lg:gap-5">
      <span className="relative flex sm:mb-4 h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground/80 lg:mb-0 lg:h-11 lg:w-11">
        <Icon className="h-4 w-4 lg:h-5 lg:w-5" />
      </span>
      <div className="relative">
        <span className="block text-[30px] font-black leading-none tracking-[-0.05em] text-foreground sm:text-[44px] lg:text-[52px]">
          <span ref={ref}>{shown.toLocaleString("en-IN")}</span>
          <span className="text-muted-foreground">{stat.suffix}</span>
        </span>
        <span className="mt-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground sm:text-[11px]">
          {stat.label}
        </span>
      </div>
    </div>
  );
};

const HeroCard = ({ project }: { project: ImpactProject }) => (
  <motion.div
    variants={reveal}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, amount: 0.2 }}
    onPointerMove={trackPointer}
    style={
      {
        "--mx": "50%",
        "--my": "0%",
        background: `radial-gradient(90% 80% at 0% 0%, hsl(${PINK} / 0.16), transparent 60%), radial-gradient(80% 90% at 100% 100%, hsl(${CYAN} / 0.12), transparent 60%), linear-gradient(180deg, #ffffff, #ffffff)`,
      } as React.CSSProperties
    }
    className="group relative overflow-hidden rounded-[28px] border border-border p-6 transition-[border-color] duration-500 hover:border-foreground/30 sm:p-10 lg:p-14"
  >
    {/* cursor spotlight */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
      style={{
        background: `radial-gradient(420px circle at var(--mx) var(--my), hsl(${PINK} / 0.12), transparent 70%)`,
      }}
    />
    {/* top accent line, pink to cyan like the two roles below */}
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-px"
      style={{
        background: `linear-gradient(90deg, transparent, hsl(${PINK} / 0.9), hsl(${CYAN} / 0.9), transparent)`,
      }}
    />
    {/* ghost lettering */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-10 -right-4 select-none text-[220px] font-black leading-none tracking-[-0.08em] sm:text-[320px] lg:-bottom-16 lg:text-[420px]"
      style={{
        color: "transparent",
        WebkitTextStroke: `1px hsl(${PINK} / 0.16)`,
      }}
    >
      AI
    </span>

    <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
      {/* Left: story */}
      <div>
        <h3>
          <span className="sr-only">{project.title}</span>
          {project.logoUrl ? (
            <img
              src={project.logoUrl}
              alt=""
              width={1180}
              height={285}
              decoding="async"
              draggable={false}
              className="h-auto w-4/5 max-w-[448px] select-none rounded-2xl bg-[#151515] px-5 py-4"
            />
          ) : (
            <span
              aria-hidden="true"
              className="block text-[48px] font-black leading-[0.9] tracking-[-0.06em] text-foreground sm:text-[76px]"
            >
              {project.title}
            </span>
          )}
        </h3>

        {project.tagline ? (
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground sm:text-[12px]">
            {project.tagline}
          </p>
        ) : null}

        {project.intro ? (
          <p className="mt-6 max-w-[56ch] text-[15px] leading-relaxed text-foreground/80 sm:text-[17px]">
            {project.intro}
          </p>
        ) : null}

        {/* the roles, colour-keyed to the cards below */}
        {project.roles.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-2">
            {project.roles.map((role) => {
              const Icon = ROLE_ICON[role.id];
              return (
                <span
                  key={role.id}
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold tracking-tight text-foreground/80"
                  style={{
                    borderColor: `hsl(${role.hue} / 0.35)`,
                    background: `hsl(${role.hue} / 0.08)`,
                  }}
                >
                  <Icon
                    className="h-3.5 w-3.5"
                    style={{ color: `hsl(${role.hue})` }}
                  />
                  {role.index} · {role.chip}
                </span>
              );
            })}
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
          {project.linkUrl ? (
            <a
              href={project.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-[13px] font-bold text-background transition hover:bg-accent hover:text-accent-foreground"
            >
              {project.linkLabel} <ArrowUpRight className="h-4 w-4" />
            </a>
          ) : null}
          {project.partners.length > 0 ? (
            <p className="text-[11px] leading-snug text-muted-foreground sm:text-[12px]">
              {project.partners.map((name, i) => (
                <span key={name}>
                  {i > 0 ? (
                    <span className="px-1.5 text-muted-foreground">×</span>
                  ) : null}
                  {name}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </div>

      {/* Right: reach */}
      {project.stats.length > 0 ? (
        <div>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:text-[11px]">
            {project.reachLabel}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-1 lg:gap-3.5">
            {project.stats.map((stat, i) => (
              <StatTile key={stat.label} stat={stat} index={i} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  </motion.div>
);

const ROLE_ICON = { build: Code2, speak: Mic } as const;

/** Role card: tinted per role, with a cursor-following spotlight, a giant ghost numeral and a pull-quote. */
const RoleCard = ({ role, index, deck = false }: { role: ImpactRole; index: number; deck?: boolean }) => {
  const Icon = ROLE_ICON[role.id];
  const tint = (alpha: number) => `hsl(${role.hue} / ${alpha})`;

  return (
    <motion.article
      custom={index}
      variants={reveal}
      initial={deck ? false : "hidden"}
      whileInView={deck ? undefined : "show"}
      viewport={{ once: true, amount: 0.15 }}
      onPointerMove={trackPointer}
      style={
        {
          "--mx": "50%",
          "--my": "0%",
          background: `radial-gradient(120% 70% at 0% 0%, ${tint(0.13)}, transparent 60%), linear-gradient(180deg, transparent, transparent)${deck ? ", #ffffff" : ", #ffffff"}`,
        } as React.CSSProperties
      }
      className={`group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-border p-6 transition-[border-color] duration-500 hover:border-foreground/30 sm:p-8 ${deck ? "shadow-[0_18px_40px_rgba(20,18,12,0.10)]" : ""}`}
    >
      {/* cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(320px circle at var(--mx) var(--my), ${tint(0.14)}, transparent 70%)`,
        }}
      />
      {/* top accent line */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${tint(0.9)}, transparent)`,
        }}
      />
      {/* ghost numeral */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-6 select-none text-[150px] font-black leading-none tracking-[-0.08em] sm:text-[190px]"
        style={{ color: "transparent", WebkitTextStroke: `1px ${tint(0.22)}` }}
      >
        {role.index}
      </span>

      <div className="relative flex items-start justify-between gap-4">
        <span
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] sm:text-[11px]"
          style={{
            color: ink(role.hue),
            borderColor: tint(0.35),
            background: tint(0.08),
          }}
        >
          <Icon className="h-3.5 w-3.5" />
          {role.kicker}
        </span>
      </div>

      <div className="relative mt-8 flex items-baseline gap-3">
        <span
          className="text-[64px] font-black leading-[0.8] tracking-[-0.06em] sm:text-[84px]"
          style={{ color: ink(role.hue) }}
        >
          {role.figure}
        </span>
        <span className="font-mono text-[11px] uppercase leading-snug tracking-[0.18em] text-muted-foreground">
          {role.unit}
          <br />
          on the mission
        </span>
      </div>

      <h4 className="relative mt-5 text-[26px] font-black leading-[1.02] tracking-[-0.04em] text-foreground sm:text-[34px]">
        {role.title}
      </h4>

      <p className="relative mt-5 text-[15px] leading-relaxed text-foreground/80 sm:text-[17px]">
        {role.lead}
      </p>
      <p className="relative mt-4 text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">
        {role.body}
      </p>

      <blockquote
        className="relative mt-6 border-l-2 py-1 pl-4 text-[15px] font-semibold leading-snug tracking-tight text-foreground sm:text-[17px]"
        style={{ borderColor: tint(0.9) }}
      >
        {role.quote}
      </blockquote>

      <ul className="relative mt-auto flex flex-wrap gap-2 pt-7">
        {role.tags.map((tag) => (
          <li
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-[11px] tracking-tight text-foreground/80"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: tint(1) }}
            />
            {tag}
          </li>
        ))}
      </ul>
    </motion.article>
  );
};

/**
 * Phone layout: the role cards sit one over another like a deck. Tapping the deck sends the front card to the
 * back (it lifts up, then slides in behind) and brings the next one forward.
 */
const RoleDeck = ({ roles }: { roles: ImpactRole[] }) => {
  const [front, setFront] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const n = roles.length;
  const shuffle = () => {
    setLeft(front);
    setFront((front + 1) % n);
  };

  return (
    <div className="mt-4">
      <div
        role="button"
        tabIndex={0}
        aria-label={`Shuffle cards, showing ${front + 1} of ${n}`}
        onClick={shuffle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            shuffle();
          }
        }}
        className="grid cursor-pointer pb-8 [&>*]:col-start-1 [&>*]:row-start-1"
      >
        {roles.map((role, i) => {
          const pos = (i - front + n) % n;
          const peek = Math.min(pos, 2) * 14;
          const leaving = i === left;
          return (
            <motion.div
              key={role.id}
              className="relative h-full"
              initial={false}
              animate={{
                y: leaving ? [0, -48, peek] : peek,
                scale: 1 - Math.min(pos, 2) * 0.045,
                zIndex: leaving ? [n, n, 0] : n - pos,
                filter: `brightness(${pos === 0 ? 1 : 0.97})`,
              }}
              transition={{ duration: leaving ? 0.55 : 0.45, ease: motionEase, times: leaving ? [0, 0.45, 1] : undefined }}
              style={{ transformOrigin: "50% 100%", pointerEvents: pos === 0 ? "auto" : "none" }}
            >
              {/* Solid backing plate the swarm leaves alone: the card itself is built layer by layer, and this keeps the card underneath from showing through while that happens. */}
              <div aria-hidden="true" data-sr-skip className="absolute inset-0 rounded-[26px] bg-card" />
              <RoleCard role={role} index={i} deck />
            </motion.div>
          );
        })}
      </div>
      <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        Tap to shuffle · {front + 1} / {n}
      </p>
    </div>
  );
};

const ImpactContent = ({ project }: { project: ImpactProject }) => {
  const isMobile = useIsMobile();
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const glowA = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const glowB = useTransform(scrollYProgress, [0, 1], [0, 70]);

  return (
    <section
      id="impact"
      ref={sectionRef}
      className="relative w-full scroll-mt-20"
    >
      {/* Glows stay inside <main>'s clip box (body has 16px side padding and main is overflow-hidden), and each
          radial gradient is fully transparent at its own edge, so nothing is ever cut mid-intensity. */}
      <motion.div
        aria-hidden="true"
        style={{
          y: glowA,
          background:
            "radial-gradient(closest-side, hsl(330 100% 65% / 0.16), hsl(330 100% 65% / 0.06) 55%, transparent 100%)",
        }}
        className="pointer-events-none absolute left-0 top-[4%] h-[min(78vw,640px)] w-[min(78vw,640px)]"
      />
      <motion.div
        aria-hidden="true"
        style={{
          y: glowB,
          background:
            "radial-gradient(closest-side, hsl(214 70% 50% / 0.18), hsl(214 70% 50% / 0.06) 55%, transparent 100%)",
        }}
        className="pointer-events-none absolute right-0 top-[45%] h-[min(88vw,720px)] w-[min(88vw,720px)]"
      />

      <div className="relative mx-auto w-full max-w-[1240px] px-4 pt-14 sm:px-6 sm:pt-16 md:px-10 md:pt-20 lg:px-12 lg:pt-24">
        <SectionTitle
          label={project.sectionLabel}
          aside={project.sectionAside}
        />

        {/* Hero */}
        <HeroCard project={project} />

        {/* Two roles */}
        {isMobile && project.roles.length > 1 ? (
          <RoleDeck roles={project.roles} />
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 md:gap-6">
            {project.roles.map((role, i) => (
              <RoleCard key={role.id} role={role} index={i} />
            ))}
          </div>
        )}

        {project.workshops.length > 0 ? (
          <WorkshopStrip workshops={project.workshops} />
        ) : null}
      </div>
    </section>
  );
};

/**
 * The content is managed in the database (/api/impact). The bundled copy is shown while that loads, so the section
 * never pops in, and it is also the fallback when the request fails. An empty or unusable table hides the section.
 */
// The bundled copy goes through the same normalizer as database rows, so while it is shown and after the
// real data arrives the slide paths (and so their React keys) are identical and no image remounts.
const bundledImpact = normalizeImpact([impactProject]) ?? impactProject;

const ImpactSection = () => {
  const { data, isError } = useQuery({
    queryKey: ["impact-project"],
    queryFn: fetchImpact,
    retry: 1,
    placeholderData: bundledImpact,
  });
  const project = data ?? (isError ? bundledImpact : null);
  if (!project) return null;
  return <ImpactContent project={project} />;
};

export default ImpactSection;
