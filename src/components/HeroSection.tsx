import { useEffect, useState } from "react";
import { OrbitHero, type OrbitPanel } from "@/components/ui/orbit-cards-hero";

const sectionAnchors = [
  { id: "impact", label: "Impact" },
  { id: "featured", label: "Featured" },
  { id: "gallery", label: "Gallery" },
  { id: "contact", label: "Contact" },
];

const CHANNEL = "https://www.youtube.com/@itsmeabirmohanta";
const RESUME = "https://drive.google.com/file/d/1USv0bAengy-b4OSz7_ZfTzFXlPB0VtV1/view?usp=sharing";
const RECAP = "https://music.youtube.com/playlist?list=LRYRZAnztJXjW4kD7HIDX3FSyMLXX6PBDRLSg&si=wp8xbPYHe45WO8Cu&drli=1";

// Real work only: every card on the ring has a picture, a name and somewhere to go.
const work = (name: string) => `/hero/work-${name}.webp`;
const panels: OrbitPanel[] = [
  { title: "Miso: AI Butler", kind: "Desktop app", image: work("miso"), href: "https://miso.abirmahanta.in" },
  { title: "Yashoda AI Mission", kind: "Impact project", image: work("yashoda"), href: "#impact" },
  { title: "CPU Simulator", kind: "Web app", image: work("cpu"), href: "https://cpusimulator.tech/" },
  { title: "COGNITIA 2026", kind: "Event design", image: work("cognitia"), href: "#events" },
  { title: "Certificate Platform", kind: "Web app", image: work("certificate"), href: "https://certificate.yashoda.live/" },
  { title: "AI Impact Report", kind: "Print design", image: work("report"), href: "#print" },
  { title: "Beast Life Ghee", kind: "Packaging", image: work("packaging"), href: "#gallery" },
  { title: "Investment Dashboard", kind: "Web app", image: work("invest"), href: "https://investmentdashboard.abirmahanta.site/" },
  { title: "TechSprint 4.0", kind: "Event design", image: work("techsprint"), href: "#events" },
  { title: "Kidureka", kind: "Brand identity", image: work("kidureka"), href: "#gallery" },
];

const RecapCard = () => (
  <a className="recap" href={RECAP} target="_blank" rel="noreferrer">
    <img src="/hero/recap-2026.webp" alt="2026 recap artwork" />
    <h4>'26 YouTube Recap</h4>
    <p>Good vibes &amp; groovy tempos</p>
  </a>
);

const useDesktopVideo = () => {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return enabled;
};

const IntroVideo = () => {
  const showVideo = useDesktopVideo();
  return showVideo ? (
    <video autoPlay muted loop playsInline aria-label="Portfolio intro video">
      <source src="/Graphic_Designer_s_Portfolio_Intro_Video_web.mp4" type="video/mp4" />
    </video>
  ) : (
    <a href={CHANNEL} target="_blank" rel="noreferrer">
      <span className="wave">
        <b />
        <b />
        <b />
        <b />
        <b />
      </span>
      <h4>{"Watch my\nchannel"}</h4>
      <p>{"Design and chill\non YouTube"}</p>
    </a>
  );
};

const HeroSection = () => {
  const [activeSection, setActiveSection] = useState(sectionAnchors[0].id);

  // Scroll-spy: the active pill is the last section whose top has passed a line 35% down the screen.
  // Positions are read on every scroll (not observed once), so sections that mount late (lazy-loaded) and
  // very tall sections are both handled, and at the very bottom the last section wins.
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const probe = window.innerHeight * 0.35;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = sectionAnchors[0].id;

      for (const anchor of sectionAnchors) {
        const el = document.getElementById(anchor.id);
        if (el && el.getBoundingClientRect().top <= probe) current = anchor.id;
      }
      if (atBottom) current = sectionAnchors[sectionAnchors.length - 1].id;

      setActiveSection(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // lazy sections change the page height as they mount, so re-check shortly after load too
    const settle = window.setTimeout(update, 1500);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(settle);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <OrbitHero
      brand="abir mahanta"
      nav={sectionAnchors.map((anchor) => ({
        label: anchor.label,
        href: `#${anchor.id}`,
        active: activeSection === anchor.id,
        onClick: () => setActiveSection(anchor.id),
      }))}
      navCta={{ label: "Resume", href: RESUME }}
      titleLine1="Design"
      titleLine2="& Chill"
      subtitle="Hi, I'm Abir, a designer and developer working where visual design meets product thinking."
      primaryCta={{ label: "See my work", href: "#featured", text: "Projects and\ncase studies" }}
      secondaryCta={{ label: "Watch on YouTube", href: CHANNEL, text: "Design and chill\non my channel" }}
      portrait={{ src: "/hero/abir-cutout-web.webp", alt: "Abir Mahanta" }}
      panels={panels}
      leftCard={<RecapCard />}
      rightCard={<IntroVideo />}
      photoCard={{ src: "/IMG_6754.webp", alt: "Abir with event guest" }}
      badge="DESIGN & CHILL • EVERYDAY —"
      noteLeft={"Usability, clarity and\nreal-world impact."}
      noteRight={"Good design.\nGood vibes."}
    />
  );
};

export default HeroSection;
