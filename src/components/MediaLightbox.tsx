import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Loader2, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { MediaItem } from "@/data/media";

type MediaLightboxProps = {
  items: MediaItem[];
  /** Index being viewed, or null when closed. */
  index: number | null;
  heading?: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

/** How long an embed may stay silent before we offer a way out. */
const SLOW_EMBED_MS = 7000;

/**
 * Instagram embeds are a white card: a 54px profile header, a 4:5 media area, then a footer
 * (likes, "View more on Instagram"). The iframe is cross-origin so we can't restyle it, but we can
 * clip it: shift it up by the header and let the footer fall outside our frame. The frame is then
 * exactly the media (4:5) and the card chrome never shows. Set to false to show the full card.
 */
const CROP_INSTAGRAM_CHROME = true;
const IG_HEADER_PX = 54;
/** Extra iframe height below the media so the embed never has a reason to scroll. */
const IG_SLACK_PX = 260;

const PLAYER_SHADOW = "shadow-[0_30px_80px_rgba(0,0,0,0.6),0_0_70px_rgba(255,79,163,0.12)]";

/** Frame size for a portrait player: as wide as fits, capped by screen width and by the height left under the header + filmstrip. */
const frameStyle = (ratio: number) => ({
  aspectRatio: `1 / ${ratio}`,
  width: `min(92vw, ${ratio < 1 ? 540 : 420}px, max(180px, calc((100dvh - 290px) / ${ratio})))`,
});

/** The still we can show for an item (cover frame, or the image itself). */
const stillOf = (item: MediaItem) => item.thumbnail ?? (item.type === "image" ? item.src : undefined);

/**
 * An iframe that doesn't pop in blank: a poster + spinner stand in until the
 * embed reports loaded, then the player fades in over it. If nothing happens
 * for a while (private/deleted post, blocked network) we say so and link out.
 */
const EmbedFrame = ({
  item,
  className,
  allow,
  style,
  crop = false,
}: {
  item: MediaItem;
  className: string;
  allow: string;
  style?: CSSProperties;
  /** Show only the media area of an Instagram embed (see CROP_INSTAGRAM_CHROME). */
  crop?: boolean;
}) => {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  /** Bumped by "Try again": remounts the iframe so a stalled embed gets a fresh request. */
  const [attempt, setAttempt] = useState(0);
  const still = stillOf(item);

  useEffect(() => {
    if (loaded) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_EMBED_MS);
    return () => window.clearTimeout(timer);
  }, [loaded, attempt]);

  const retry = () => {
    setSlow(false);
    setLoaded(false);
    setAttempt((n) => n + 1);
  };

  return (
    <div className={`relative overflow-hidden bg-[#0b0b0d] ${className}`} style={style}>
      {/* stand-in while the embed loads */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
        {still ? (
          <img src={still} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-md" draggable={false} />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/50 to-black/70" />
        <Loader2 className="relative h-6 w-6 animate-spin text-white/80" aria-hidden="true" />
        <p className="relative text-[11px] uppercase tracking-[0.2em] text-white/60" role="status">
          {slow ? "Taking longer than usual" : "Loading player"}
        </p>
        {slow ? (
          <div className="relative flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={retry}
              className="rounded-full border border-white/25 bg-white px-4 py-1.5 text-[12px] font-semibold text-black transition-colors hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Try again
            </button>
            {item.externalUrl ? (
              <a
                href={item.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="inline-flex items-center gap-1.5">
                  Open on Instagram <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      <iframe
        key={attempt}
        src={item.src}
        title={item.title}
        allow={allow}
        allowFullScreen
        // cropped embeds must never show a scrollbar of their own
        scrolling={crop ? "no" : undefined}
        onLoad={() => setLoaded(true)}
        className={`absolute left-0 w-full transition-opacity duration-500 ${crop ? "" : "top-0 h-full"} ${
          // until it has loaded the iframe is invisible AND must not catch clicks, or it blocks the fallback buttons under it
          loaded ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={crop ? { top: -IG_HEADER_PX, height: `calc(100% + ${IG_HEADER_PX + IG_SLACK_PX}px)` } : undefined}
      />
    </div>
  );
};

/** A themed stand-in for a post that can't be embedded cleanly: the cover, a play badge, and a link out. */
const LinkCard = ({ item }: { item: MediaItem }) => {
  const still = stillOf(item);
  return (
    <a
      href={item.externalUrl ?? item.src}
      target="_blank"
      rel="noreferrer"
      aria-label={`Watch ${item.title} on Instagram (opens in a new tab)`}
      className={`group relative block overflow-hidden rounded-[18px] border border-white/10 bg-[#0b0b0d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${PLAYER_SHADOW}`}
      style={frameStyle(item.frameRatio ?? 1.25)}
    >
      {still ? (
        <img
          src={still}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          draggable={false}
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white shadow-[0_14px_30px_rgba(0,0,0,0.4)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
        <Play className="ml-0.5 h-6 w-6 fill-current" />
      </span>
      <span className="absolute inset-x-3 bottom-3 rounded-full border border-white/20 bg-black/55 px-4 py-2 text-center text-[12px] font-medium text-white backdrop-blur-md sm:text-[13px]">
        <span className="inline-flex items-center justify-center gap-1.5">
          Watch on Instagram <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </span>
    </a>
  );
};

const MediaStage = ({ item }: { item: MediaItem }) => {
  if (item.type === "link") return <LinkCard item={item} />;

  if (item.type === "image") {
    return (
      <img
        src={item.src}
        alt={item.title}
        className={`max-h-full max-w-full rounded-[14px] object-contain ${PLAYER_SHADOW}`}
        draggable={false}
      />
    );
  }

  if (item.type === "video") {
    return (
      <video
        src={item.src}
        controls
        playsInline
        poster={item.thumbnail}
        className={`max-h-full max-w-full rounded-[14px] bg-black ${PLAYER_SHADOW}`}
      />
    );
  }

  if (item.type === "pdf") {
    return (
      <iframe
        src={item.src}
        title={item.title}
        className="h-full w-full max-w-4xl rounded-[14px] border border-white/10 bg-white"
      />
    );
  }

  if (item.aspect === "portrait") {
    const allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen";

    if (CROP_INSTAGRAM_CHROME) {
      // the frame is exactly the media area: 4:5 for reels and portrait posts, 3:2 for landscape photo carousels
      return (
        <EmbedFrame
          item={item}
          allow={allow}
          crop
          style={frameStyle(item.frameRatio ?? 1.25)}
          className={`rounded-[18px] border border-white/10 ${PLAYER_SHADOW}`}
        />
      );
    }

    return (
      <EmbedFrame
        item={item}
        allow={allow}
        className={`h-full max-h-[780px] w-[min(92vw,420px)] rounded-[18px] border border-white/10 ${PLAYER_SHADOW}`}
      />
    );
  }

  return (
    <EmbedFrame
      item={item}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      className={`aspect-video w-full max-w-5xl rounded-[14px] border border-white/10 ${PLAYER_SHADOW}`}
    />
  );
};

/** Thumbnail rail: jump to any file, and always see where you are. */
const Filmstrip = ({
  items,
  index,
  onSelect,
}: {
  items: MediaItem[];
  index: number;
  onSelect: (index: number) => void;
}) => (
  <div className="relative z-10 flex justify-center px-4 pb-4 sm:pb-5" onClick={(e) => e.stopPropagation()}>
    <div className="flex max-w-full items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((entry, i) => {
        const still = stillOf(entry);
        const active = i === index;
        return (
          <button
            key={`${i}-${entry.src}`}
            type="button"
            aria-label={`Show ${entry.title}`}
            aria-current={active ? "true" : undefined}
            onClick={() => onSelect(i)}
            className={`relative flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border bg-white/5 text-[11px] font-semibold text-white/70 transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active
                ? "scale-105 border-accent opacity-100 shadow-[0_0_0_2px_hsl(var(--accent)/0.35)]"
                : "border-white/15 opacity-55 hover:opacity-100"
            }`}
          >
            {still ? (
              <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
            ) : (
              i + 1
            )}
          </button>
        );
      })}
    </div>
  </div>
);

const MediaLightbox = ({ items, index, heading, onIndexChange, onClose }: MediaLightboxProps) => {
  const isOpen = index !== null && items[index] !== undefined;
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const go = useCallback(
    (delta: number) => {
      if (index === null || items.length < 2) return;
      onIndexChange((index + delta + items.length) % items.length);
    },
    [index, items.length, onIndexChange],
  );

  useEffect(() => {
    if (!isOpen) return;

    returnFocus.current = document.activeElement;
    closeRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // The viewer sits on top of an open folder that also closes on Escape. Take the key first
        // (capture phase) and stop it there, so Escape closes only the viewer, like the X button does.
        event.stopPropagation();
        onClose();
      } else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey, true);

    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
      if (returnFocus.current instanceof HTMLElement) returnFocus.current.focus();
    };
  }, [isOpen, go, onClose]);

  if (typeof document === "undefined") return null;

  const item = isOpen ? items[index as number] : null;
  const backdropStill = item ? stillOf(item) : undefined;

  return createPortal(
    <AnimatePresence>
      {item ? (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={heading ? `${heading}: ${item.title}` : item.title}
          className="theme-dark fixed inset-0 z-[110] flex flex-col bg-black/85 backdrop-blur-xl"
          style={{ height: "100dvh" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease }}
          onClick={onClose}
        >
          {/* ambient light: the current file's cover, blurred, crossfading as you browse */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <AnimatePresence initial={false}>
              {backdropStill ? (
                <motion.img
                  key={backdropStill}
                  src={backdropStill}
                  alt=""
                  className="absolute inset-0 h-full w-full scale-125 object-cover blur-3xl"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.38 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease }}
                  draggable={false}
                />
              ) : null}
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
          </div>

          <div
            className="relative z-10 flex items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              {heading ? (
                <p className="text-[10px] uppercase tracking-[0.2em] text-accent sm:text-[11px]">{heading}</p>
              ) : null}
              <p className="truncate text-lg font-bold tracking-tight text-white sm:text-2xl">{item.title}</p>
              {item.description ? (
                <p className="mt-1 max-w-xl text-xs leading-snug text-white/70 sm:text-sm">{item.description}</p>
              ) : null}
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-[13px]">
                {item.meta ? <span className="text-white/50">{item.meta}</span> : null}
                {item.externalUrl ? (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent underline-offset-4 hover:underline"
                  >
                    <span className="inline-flex items-center gap-1">
                      View on Instagram <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                ) : null}
              </div>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${index}-${item.src}`}
                className="flex h-full w-full items-center justify-center"
                initial={{ opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.28, ease }}
                onClick={(e) => e.stopPropagation()}
              >
                <MediaStage item={item} />
              </motion.div>
            </AnimatePresence>

            {items.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Previous"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(-1);
                  }}
                  className="absolute left-2 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:left-6"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(1);
                  }}
                  className="absolute right-2 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:right-6"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}
          </div>

          {items.length > 1 ? <Filmstrip items={items} index={index as number} onSelect={onIndexChange} /> : null}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};

export default MediaLightbox;
