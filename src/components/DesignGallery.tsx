import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import MediaLightbox from "@/components/MediaLightbox";
import type { GalleryItem } from "@/lib/portfolio-api";
import type { MediaItem } from "@/data/media";

const ease = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

type DesignGalleryProps = {
  items: GalleryItem[];
};

/**
 * The whole gallery laid out as a masonry wall: every piece is on the page, uncropped at its own
 * proportions, and fades in as the visitor scrolls. Nothing to click to see the work; clicking a piece
 * only opens it larger.
 */
const DesignGallery = ({ items }: DesignGalleryProps) => {
  const reduceMotion = useReducedMotion();
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  const lightboxItems = useMemo<MediaItem[]>(
    () =>
      items.map((item) => ({
        type: "image",
        src: item.image,
        title: item.title,
        meta: item.year ? `Design · ${item.year}` : "Design",
      })),
    [items],
  );

  if (items.length === 0) return null;

  return (
    <div>
      <ul className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:gap-5 xl:columns-4">
        {items.map((item, i) => (
          <motion.li
            key={item.id}
            initial={reduceMotion ? false : { opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12, margin: "0px 0px -6% 0px" }}
            transition={{ duration: 0.7, ease, delay: (i % 4) * 0.07 }}
            className="mb-3 break-inside-avoid sm:mb-4 lg:mb-5"
          >
            <button
              type="button"
              onClick={() => setViewIndex(i)}
              aria-label={`Open ${item.title} larger`}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[14px] border border-border bg-secondary/60 text-left transition-[transform,border-color,box-shadow] duration-500 hover:-translate-y-1 hover:border-foreground/30 hover:shadow-[0_18px_40px_rgba(20,18,12,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:rounded-[18px]"
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="block h-auto w-full select-none"
              />

              {/* caption appears on hover or keyboard focus only */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:px-4 sm:pb-4">
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] tabular-nums tracking-[0.2em] text-white/55">{pad(i + 1)}</p>
                    <p className="truncate text-[13px] font-semibold text-white sm:text-[14px]">{item.title}</p>
                    {item.year ? <p className="text-[11px] text-white/60">{item.year}</p> : null}
                  </div>
                  <ArrowUpRight
                    className="theme-dark h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </button>
          </motion.li>
        ))}
      </ul>

      <MediaLightbox
        items={lightboxItems}
        index={viewIndex}
        heading="Design Gallery"
        onIndexChange={setViewIndex}
        onClose={() => setViewIndex(null)}
      />
    </div>
  );
};

export default DesignGallery;
