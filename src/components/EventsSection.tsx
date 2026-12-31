import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import MediaLightbox from "@/components/MediaLightbox";
import SectionTitle from "@/components/SectionTitle";
import GlassFolder, { type FolderFile } from "@/components/ui/glass-folder-cards";
import { events as staticEvents, type EventEntry } from "@/data/events";
import { fetchEvents, fingerprint } from "@/lib/portfolio-api";
import { THEME_ART, type MediaItem } from "@/data/media";

const motionEase = [0.22, 1, 0.36, 1] as const;

const FOLDER_MAX_WIDTH = 340;
/** Side gutters of the section (px-4 = 16px each side) plus a little air. */
const MOBILE_GUTTER = 40;

const mediaLabel = (item: MediaItem) => {
  if (item.meta) return item.meta;
  if (item.type === "embed" || item.type === "video" || item.type === "link") return "Video";
  if (item.type === "pdf") return "PDF";
  return "Image";
};

const toFolderFiles = (media: MediaItem[]): FolderFile[] =>
  media.map((item): FolderFile => {
    const still = item.thumbnail ?? (item.type === "image" ? item.src : undefined);
    return {
      name: item.title,
      meta: mediaLabel(item),
      description: item.description,
      ...(still ? { image: still } : { art: THEME_ART.graphite }),
    };
  });

const ACTION_LABEL: Record<MediaItem["type"], string> = {
  image: "View",
  pdf: "Read",
  video: "Watch",
  embed: "Watch",
  link: "Watch",
};

/** Light preview: a small glass card that replaces the folder caption while a file is hovered or focused. */
const FilePreview = ({ item }: { item: MediaItem }) => {
  const still = item.thumbnail ?? (item.type === "image" ? item.src : undefined);
  return (
    <div className="flex w-full items-center gap-3 rounded-[16px] border border-border bg-secondary/60 p-2.5 text-left shadow-[0_18px_40px_rgba(20,18,12,0.10)] backdrop-blur-xl">
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-border bg-[linear-gradient(145deg,rgba(255,79,163,0.35),rgba(255,255,255,0.9))]">
        {still ? <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} /> : null}
        <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md">
          <Play className="h-3 w-3 fill-current" />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] uppercase tracking-[0.16em] text-accent">{item.meta}</span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {ACTION_LABEL[item.type]} <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </span>
        <span className="block truncate text-[13px] font-semibold tracking-tight text-foreground">{item.title}</span>
        {item.description ? (
          <span className="line-clamp-2 block text-[12px] leading-snug text-muted-foreground">{item.description}</span>
        ) : null}
      </span>
    </div>
  );
};

/** Folder width that never overflows a narrow phone. */
const useFolderWidth = () => {
  const [width, setWidth] = useState(FOLDER_MAX_WIDTH);

  useEffect(() => {
    const update = () => setWidth(Math.max(260, Math.min(FOLDER_MAX_WIDTH, window.innerWidth - MOBILE_GUTTER)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return width;
};

const EMPTY_EVENTS: EventEntry[] = [];

const EventsSection = () => {
  const [active, setActive] = useState<{ event: EventEntry; index: number } | null>(null);
  const [hovered, setHovered] = useState<{ slug: string; index: number } | null>(null);
  const folderWidth = useFolderWidth();

  // Events are managed in the database. The bundled list is only a fallback when the API request fails,
  // so an empty or edited table is shown as-is.
  const { data: remoteEvents, isError } = useQuery({ queryKey: ["events"], queryFn: fetchEvents, retry: 1 });
  const events = remoteEvents ?? (isError ? staticEvents : EMPTY_EVENTS);

  const folderFiles = useMemo(() => events.map((event) => toFolderFiles(event.media)), [events]);

  // same gentle scroll parallax the Channel Videos / Gallery sections use
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [14, -14]);

  if (events.length === 0) return null;

  return (
    <motion.section
      id="events"
      ref={sectionRef}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, ease: motionEase }}
      className="relative mx-auto w-full max-w-[1240px] scroll-mt-20 px-4 pt-12 sm:px-6 sm:pt-14 md:px-10 md:pt-18 lg:px-12 lg:pt-22"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl animate-pulse-soft"
      />

      {/* title + content travel together, exactly like the other sections' parallax */}
      <motion.div style={{ y: parallaxY }}>
        <SectionTitle label="Built for the crowd" aside="Open a folder · Pick a file" />

        <div className="grid grid-cols-1 items-end justify-items-center gap-x-8 gap-y-14 pt-2 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event, i) => (
            <div key={event.slug} className="flex flex-col items-center">
              <GlassFolder
                // the folder keeps its files in state, so rebuild it whenever this event's data changes
                key={fingerprint(event)}
                label={event.title}
                meta={`${event.year} · ${event.media.length} ${event.media.length === 1 ? "file" : "files"}`}
                tone="light"
                art={event.art}
                seed={event.seed}
                files={folderFiles[i]}
                action="more"
                menu={[{ label: "View all media", onSelect: () => setActive({ event, index: 0 }) }]}
                labelPlacement="bottom-left"
                width={folderWidth}
                appearDelay={i * 140}
                onFileSelect={(_, index) => {
                  setHovered(null);
                  setActive({ event, index });
                }}
                onFileHover={(_, index) => setHovered(index < 0 ? null : { slug: event.slug, index })}
                onOpenChange={(isOpen) => {
                  if (!isOpen) setHovered(null);
                }}
              />
              {/* fixed height so swapping caption <-> preview never shifts the layout */}
              <div className="relative mt-3 flex h-[76px] w-full max-w-[330px] items-center justify-center">
                <AnimatePresence mode="wait" initial={false}>
                  {hovered?.slug === event.slug && event.media[hovered.index] ? (
                    <motion.div
                      key={`file-${hovered.index}`}
                      className="w-full"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: motionEase }}
                    >
                      <FilePreview item={event.media[hovered.index]} />
                    </motion.div>
                  ) : (
                    <motion.p
                      key="caption"
                      className="max-w-[300px] text-center text-[13px] leading-relaxed text-muted-foreground"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      {event.description}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <MediaLightbox
        items={active?.event.media ?? []}
        index={active?.index ?? null}
        heading={active?.event.title}
        onIndexChange={(index) => setActive((current) => (current ? { ...current, index } : current))}
        onClose={() => setActive(null)}
      />
    </motion.section>
  );
};

export default EventsSection;
