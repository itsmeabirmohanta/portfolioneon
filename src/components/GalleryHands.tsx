import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import MediaLightbox from "@/components/MediaLightbox";
import { CardHandGallery, type FanCardItem } from "@/components/ui/card-hand-gallery";
import type { GalleryItem } from "@/lib/portfolio-api";
import type { MediaItem } from "@/data/media";

/** A hand reads best at about this many cards; more than that and the fan gets too tight. */
const HAND_SIZE = 7;

/** Split into the fewest hands of at most HAND_SIZE, sized as evenly as possible (33 -> 7,7,7,6,6). */
const toHands = (items: GalleryItem[]): GalleryItem[][] => {
  if (items.length === 0) return [];
  const hands = Math.ceil(items.length / HAND_SIZE);
  const base = Math.floor(items.length / hands);
  const extra = items.length % hands;
  const result: GalleryItem[][] = [];
  let start = 0;
  for (let i = 0; i < hands; i++) {
    const size = base + (i < extra ? 1 : 0);
    result.push(items.slice(start, start + size));
    start += size;
  }
  return result;
};

const pad = (n: number) => String(n).padStart(2, "0");

type GalleryHandsProps = {
  items: GalleryItem[];
};

/**
 * The design gallery as a hand of cards. Pick a card to bring it forward, "Next hand" deals the next group,
 * and "View full design" opens the uncropped image (the cards crop to 5:7).
 */
const GalleryHands = ({ items }: GalleryHandsProps) => {
  const hands = useMemo(() => toHands(items), [items]);
  const [handIndex, setHandIndex] = useState(0);
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  // the list can shrink when the database changes: never point past the last hand
  const safeHand = Math.min(handIndex, Math.max(0, hands.length - 1));
  const hand = useMemo(() => hands[safeHand] ?? [], [hands, safeHand]);

  const cards = useMemo<FanCardItem[]>(
    () =>
      hand.map((item) => ({
        id: String(item.id),
        src: item.image,
        title: item.title,
        description: item.year ? `Designed in ${item.year}.` : undefined,
      })),
    [hand],
  );

  // the lightbox browses the whole gallery, in the same order as the hands
  const flat = useMemo(() => hands.flat(), [hands]);
  const lightboxItems = useMemo<MediaItem[]>(
    () => flat.map((item) => ({ type: "image", src: item.image, title: item.title, meta: item.year ? `Design · ${item.year}` : "Design" })),
    [flat],
  );

  // the active card is controlled so the full-design button knows which one is up front
  const activeCardId = cards.some((c) => c.id === activeId) ? activeId : cards[0]?.id;

  useEffect(() => {
    setActiveId(undefined);
  }, [safeHand]);

  const dealNext = useCallback(() => {
    if (hands.length < 2) return;
    setHandIndex((safeHand + 1) % hands.length);
  }, [hands.length, safeHand]);

  const openFull = useCallback(() => {
    const index = flat.findIndex((item) => String(item.id) === activeCardId);
    if (index >= 0) setViewIndex(index);
  }, [flat, activeCardId]);

  if (hands.length === 0) return null;

  const nextHand = hands.length > 1 ? (safeHand + 1) % hands.length : null;

  return (
    <div>
      <CardHandGallery
        // a fresh hand mounts fresh, so the cards deal in rather than morph from the old group
        key={safeHand}
        cards={cards}
        activeId={activeCardId}
        onSelect={(card) => setActiveId(card.id)}
        className="mx-auto max-w-5xl"
      />

      <div className="mx-auto mt-6 flex max-w-5xl items-center justify-between gap-3 sm:mt-8 sm:gap-4">
        <p className="min-w-0 truncate text-[11px] uppercase tracking-[0.18em] text-white/50 sm:text-[12px] sm:tracking-[0.22em]" aria-live="polite">
          Hand {pad(safeHand + 1)} / {pad(hands.length)}
        </p>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={openFull}
            className="whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 py-3 text-[12px] font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/10 sm:px-5 sm:py-2 sm:text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            View full design
          </button>

          {nextHand !== null ? (
            <button
              type="button"
              onClick={dealNext}
              className="group inline-flex items-center gap-3 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 py-3 text-[12px] font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/10 sm:px-5 sm:py-2 sm:text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>Next hand</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          ) : null}
        </div>
      </div>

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

export default GalleryHands;
