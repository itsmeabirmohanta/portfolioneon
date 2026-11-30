import { useQuery } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import MediaLightbox from "@/components/MediaLightbox";
import SectionTitle from "@/components/SectionTitle";
import { FrostedFolderLookbook, type FolderSheet } from "@/components/ui/frosted-folder-lookbook";
import { printCollections as staticCollections, type PrintCollection } from "@/data/print-materials";
import { fetchPrintCollections, fingerprint } from "@/lib/portfolio-api";

const motionEase = [0.22, 1, 0.36, 1] as const;

/** Site accent (--accent: 330 100% 65%) as hex, for the plastic tint. */
const ACCENT_HEX = "#ff4fa3";

const EMPTY_COLLECTIONS: PrintCollection[] = [];

const PrintMaterialsSection = () => {
  // Folders are managed in the database. The bundled list is only a fallback when the API request fails,
  // so an empty or edited table is shown as-is.
  const { data: remoteCollections, isError } = useQuery({ queryKey: ["print-collections"], queryFn: fetchPrintCollections, retry: 1 });
  const printCollections = remoteCollections ?? (isError ? staticCollections : EMPTY_COLLECTIONS);
  const [activeSlug, setActiveSlug] = useState(printCollections[0]?.slug);
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  const collection = printCollections.find((c) => c.slug === activeSlug) ?? printCollections[0];

  // Only the first four pieces fit in a folder; the viewer must match what's shown.
  const pieces = useMemo(() => (collection ? collection.pieces.slice(0, 4) : []), [collection]);
  const sheets = useMemo<FolderSheet[]>(
    () =>
      pieces.map((piece) => ({
        image: piece.image,
        title: piece.title,
        code: piece.kind,
        detail: piece.year,
        alt: `${piece.title}, ${piece.kind} ${piece.year}`,
      })),
    [pieces],
  );

  // same gentle scroll parallax the Channel Videos / Gallery sections use
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [14, -14]);

  // keep the active chip in view when "Check the next" moves along the (swipeable) chip row on phones
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    document.getElementById(`print-tab-${activeSlug}`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [activeSlug]);

  if (!collection) return null;

  const position = printCollections.findIndex((c) => c.slug === collection.slug);
  const next = printCollections[(position + 1) % printCollections.length];
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <motion.section
      id="print"
      ref={sectionRef}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.7, ease: motionEase }}
      className="relative mx-auto w-full max-w-[1240px] scroll-mt-20 px-4 pt-12 sm:px-6 sm:pt-14 md:px-10 md:pt-18 lg:px-12 lg:pt-22"
    >
      {/* title + content travel together, exactly like the other sections' parallax */}
      <motion.div style={{ y: parallaxY }}>
        <SectionTitle label="Made to be held" aside="Open the folder · Pick a print" />

        {printCollections.length > 1 ? (
          <div
            role="tablist"
            aria-label="Print collections"
            className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mb-5 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {printCollections.map((c) => {
              const selected = c.slug === collection.slug;
              return (
                <button
                  key={c.slug}
                  id={`print-tab-${c.slug}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveSlug(c.slug)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-[12px] sm:py-1.5 font-medium transition-colors sm:text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selected
                      ? "border-white bg-white text-black"
                      : "border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#070707]/80 sm:rounded-[30px]">
          <FrostedFolderLookbook
            // remount on switch so each collection opens fresh, closed, with its own cover
            key={collection.slug + fingerprint(collection)}
            title={collection.coverTitle}
            subtitle={collection.coverSubtitle}
            line={collection.coverLine}
            footer="Abir Mahanta"
            wordmark="AM"
            sheets={sheets}
            frameless
            tint={ACCENT_HEX}
            background="transparent"
            openLabel="Open folder"
            closeLabel="Close folder"
            height="clamp(600px, 84svh, 760px)"
            onSheetSelect={(_, index) => setViewIndex(index)}
          />
        </div>

        {printCollections.length > 1 ? (
          <div className="mt-4 flex items-center justify-between gap-3 sm:mt-5 sm:gap-4">
            <p className="min-w-0 truncate text-[11px] uppercase tracking-[0.18em] text-white/50 sm:text-[12px] sm:tracking-[0.22em]" aria-live="polite">
              {pad(position + 1)} / {pad(printCollections.length)}
              <span className="hidden sm:inline"> · {collection.label}</span>
            </p>
            <button
              type="button"
              onClick={() => setActiveSlug(next.slug)}
              className="group inline-flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-5 py-3 text-[12px] sm:py-2 font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/10 sm:text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>
                Check the next
                <span className="ml-2 hidden text-white/50 sm:inline">{next.label}</span>
              </span>
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
            </button>
          </div>
        ) : null}
      </motion.div>

      <MediaLightbox
        items={pieces.map((p) => p.media)}
        index={viewIndex !== null && viewIndex < pieces.length ? viewIndex : null}
        heading={collection.coverTitle}
        onIndexChange={setViewIndex}
        onClose={() => setViewIndex(null)}
      />
    </motion.section>
  );
};

export default PrintMaterialsSection;
