import { motion } from "framer-motion";

const motionEase = [0.22, 1, 0.36, 1] as const;

type SectionTitleProps = {
  label: string;
  /** Optional quiet hint, right-aligned on the title row (tablet and up). */
  aside?: string;
};

/** Shared heading for every portfolio section, so spacing and reveal stay identical. */
const SectionTitle = ({ label, aside }: SectionTitleProps) => (
  <motion.div
    initial={{ opacity: 0, y: 22 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.55 }}
    transition={{ duration: 0.65, ease: motionEase }}
    className="mb-6 flex items-end justify-between gap-6 sm:mb-8 md:mb-10 lg:mb-12"
  >
    <p className="font-display text-foreground text-[30px] sm:text-[40px] md:text-[52px] lg:text-[64px] leading-[1] tracking-[-0.025em] font-medium">
      {label}
    </p>
    {aside ? (
      <p className="hidden pb-1 text-right font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground md:block lg:pb-2">
        {aside}
      </p>
    ) : null}
  </motion.div>
);

export default SectionTitle;
