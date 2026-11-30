export type FeaturedProjectSeed = {
  slug: string;
  title: string;
  description: string;
  caseStudyUrl: string;
  prototypeUrl: string;
  imageUrl: string;
  displayOrder: number;
};

export type DesignGallerySeed = {
  slug: string;
  title: string;
  year: string;
  imageUrl: string;
  displayOrder: number;
};

export type ChannelVideoSeed = {
  slug: string;
  title: string;
  embedUrl: string;
  displayOrder: number;
};

export const featuredProjectSeedData: FeaturedProjectSeed[] = [
  {
    slug: "miso-ai-butler",
    title: "Miso: AI Butler",
    description: "Developed an open-source Windows desktop pet application that integrates Google Calendar with local and cloud LLM APIs for intelligent scheduling. Designed to enhance daily productivity and task management for users through a playful on-screen companion and interactive, real-time reminders.",
    caseStudyUrl: "https://miso.abirmahanta.in",
    prototypeUrl: "https://miso.abirmahanta.in",
    imageUrl: "/featured_projects/7.webp",
    displayOrder: 1,
  },
  {
    slug: "cpu-simulator",
    title: "CPU Simulator",
    description: "Developed an interactive web-based CPU simulator that visualizes core computer architecture concepts such as instruction execution and memory operations. Designed to simplify complex low-level processes for learners through an intuitive UI and real-time simulation.",
    caseStudyUrl: "https://cpusimulator.tech/",
    prototypeUrl: "https://cpusimulator.tech/",
    imageUrl: "/featured_projects/1.jpeg",
    displayOrder: 2,
  },
  {
    slug: "yashoda-ai-certificate-platform",
    title: "YASHODA AI Certificate Platform",
    description: "Created a dynamic certificate generation platform that automates personalized certificate issuance at scale. Implemented user input handling and real-time rendering to support large-scale digital literacy initiatives.",
    caseStudyUrl: "https://certificate.yashoda.live/",
    prototypeUrl: "https://certificate.yashoda.live/",
    imageUrl: "/featured_projects/3.jpeg",
    displayOrder: 3,
  },
  {
    slug: "investment-dashboard",
    title: "Investment Dashboard",
    description: "Built a data-driven investment dashboard that visualizes financial insights through an intuitive interface. Integrated key metrics and structured layouts to help users track and interpret investment performance effectively.",
    caseStudyUrl: "https://investmentdashboard.abirmahanta.site/",
    prototypeUrl: "https://investmentdashboard.abirmahanta.site/",
    imageUrl: "/featured_projects/6.jpeg",
    displayOrder: 4,
  },
  {
    slug: "abhaya-indane-website",
    title: "Abhaya Indane Website",
    description: "Built a responsive business website for an LPG distribution service, focusing on accessibility, clear service communication, and streamlined user navigation. Optimized for local users with essential information, contact flows, and trust-building design elements.",
    caseStudyUrl: "https://abhayaindane.co.in/",
    prototypeUrl: "https://abhayaindane.co.in/",
    imageUrl: "/featured_projects/2.jpeg",
    displayOrder: 5,
  },
];

export const designGallerySeedData: DesignGallerySeed[] = [
  {
    slug: "beast-life-desi-ghee-packaging",
    title: "Beast Life A2 Desi Ghee Packaging Design",
    year: "2024",
    imageUrl: "/gallery/beast-life-desi-ghee-packaging.webp",
    displayOrder: 1,
  },
  {
    slug: "bro-code-apparel-design",
    title: "Bro Code Premium T-Shirt Design",
    year: "2024",
    imageUrl: "/gallery/bro-code-apparel-design.webp",
    displayOrder: 2,
  },
  {
    slug: "lpu-academic-calendar-design",
    title: "Lovely Professional University 2026 Calendar Design",
    year: "2026",
    imageUrl: "/gallery/lpu-academic-calendar-design.webp",
    displayOrder: 3,
  },
  {
    slug: "carry-minati-youtube-banner-concept",
    title: "Carry Minati YouTube Channel Banner Concept",
    year: "2024",
    imageUrl: "/gallery/carry-minati-youtube-banner-concept.webp",
    displayOrder: 4,
  },
  {
    slug: "chattrapati-shivaji-emblem-patch-design",
    title: "Chattrapati Shivaji Maharaj Emblem T-Shirt Patch Design",
    year: "2024",
    imageUrl: "/gallery/chattrapati-shivaji-emblem-patch-design.webp",
    displayOrder: 5,
  },
  {
    slug: "esports-player-reveal-social-media",
    title: "Esports Player Reveal Social Media Campaign Design",
    year: "2024",
    imageUrl: "/gallery/esports-player-reveal-social-media.webp",
    displayOrder: 6,
  },
  {
    slug: "event-credentials-id-card-design",
    title: "Professional Event Credentials ID Card Design",
    year: "2025",
    imageUrl: "/gallery/event-credentials-id-card-design.webp",
    displayOrder: 7,
  },
  {
    slug: "digital-statecraft-forum-event-design",
    title: "Forum on Digital Statecraft: Information Warfare Event Poster",
    year: "2026",
    imageUrl: "/gallery/digital-statecraft-forum-event-design.webp",
    displayOrder: 8,
  },
  {
    slug: "hakenkreuz-controversial-product-design",
    title: "Hakenkreuz Symbol Awareness Product Packaging & Design",
    year: "2024",
    imageUrl: "/gallery/hakenkreuz-controversial-product-design.webp",
    displayOrder: 9,
  },
  {
    slug: "india-ai-impact-summit-design",
    title: "India AI Impact Summit 2026: Power, Protection & Progress Event Design",
    year: "2026",
    imageUrl: "/gallery/india-ai-impact-summit-design.webp",
    displayOrder: 10,
  },
  {
    slug: "jugador-gaming-logo-design",
    title: "Jugador Gaming Brand Logo & Identity Design",
    year: "2024",
    imageUrl: "/gallery/jugador-gaming-logo-design.webp",
    displayOrder: 11,
  },
  {
    slug: "netaji-subhas-chandra-bose-typography",
    title: "Netaji Subhas Chandra Bose Word Art & Typographic Caricature",
    year: "2024",
    imageUrl: "/gallery/netaji-subhas-chandra-bose-typography.webp",
    displayOrder: 12,
  },
  {
    slug: "multi-purpose-product-banner-design",
    title: "Multi-Purpose E-Commerce Product Banner Campaign",
    year: "2024",
    imageUrl: "/gallery/multi-purpose-product-banner-design.webp",
    displayOrder: 13,
  },
  {
    slug: "comprehensive-report-documentation-design",
    title: "Professional Report & Documentation Design System",
    year: "2024",
    imageUrl: "/gallery/comprehensive-report-documentation-design.webp",
    displayOrder: 14,
  },
  {
    slug: "india-ai-summit-qr-stand-design",
    title: "India AI Summit QR Stand & Visual Display Design",
    year: "2026",
    imageUrl: "/gallery/india-ai-summit-qr-stand-design.webp",
    displayOrder: 15,
  },
  {
    slug: "astra-merchandise-tshirt-design",
    title: "Astra Merchandise T-Shirt Design",
    year: "2026",
    imageUrl: "/gallery/astra-merchandise-tshirt-design.webp",
    displayOrder: 16,
  },
  {
    slug: "vedantu-learning-centre-hoarding-design",
    title: "Vedantu Learning Centre Hoarding Design",
    year: "2026",
    imageUrl: "/gallery/vedantu-learning-centre-hoarding-design.webp",
    displayOrder: 17,
  },
  {
    slug: "vedantu-ivsat-scholarship-social-post",
    title: "Vedantu IVSAT Scholarship Social Media Post",
    year: "2026",
    imageUrl: "/gallery/vedantu-ivsat-scholarship-social-post.webp",
    displayOrder: 18,
  },
  {
    slug: "ai-governance-editorial-collage",
    title: "AI and Governance Editorial Collage",
    year: "2026",
    imageUrl: "/gallery/ai-governance-editorial-collage.webp",
    displayOrder: 19,
  },
  {
    slug: "kidureka-brand-identity-guidelines",
    title: "Kidureka Brand Identity Guidelines",
    year: "2026",
    imageUrl: "/gallery/kidureka-brand-identity-guidelines.webp",
    displayOrder: 20,
  },
  {
    slug: "temple-heritage-editorial-illustration",
    title: "Temple Heritage Editorial Illustration",
    year: "2026",
    imageUrl: "/gallery/temple-heritage-editorial-illustration.webp",
    displayOrder: 21,
  },
  {
    slug: "ai-and-parliament-editorial-illustration",
    title: "AI and Parliament Editorial Illustration",
    year: "2026",
    imageUrl: "/gallery/ai-and-parliament-editorial-illustration.webp",
    displayOrder: 22,
  },
  {
    slug: "mojo-pizza-packaging-creative",
    title: "Mojo Pizza Packaging Creative",
    year: "2026",
    imageUrl: "/gallery/mojo-pizza-packaging-creative.webp",
    displayOrder: 23,
  },
  {
    slug: "dragon-and-queen-coming-soon-teaser",
    title: "Dragon and Queen Coming Soon Teaser Poster",
    year: "2026",
    imageUrl: "/gallery/dragon-and-queen-coming-soon-teaser.webp",
    displayOrder: 24,
  },
  {
    slug: "lpu-innotek-logo-design",
    title: "LPU Innotek Logo Design",
    year: "2026",
    imageUrl: "/gallery/lpu-innotek-logo-design.webp",
    displayOrder: 25,
  },
  {
    slug: "innovation-claims-the-throne-teaser",
    title: "Innovation Claims the Throne Teaser Poster",
    year: "2026",
    imageUrl: "/gallery/innovation-claims-the-throne-teaser.webp",
    displayOrder: 26,
  },
  {
    slug: "event-speaker-spotlight-creative",
    title: "Event Speaker Spotlight Creative",
    year: "2026",
    imageUrl: "/gallery/event-speaker-spotlight-creative.webp",
    displayOrder: 27,
  },
  {
    slug: "water-quality-monitoring-web-design",
    title: "Water Quality Monitoring Web Design",
    year: "2026",
    imageUrl: "/gallery/water-quality-monitoring-web-design.webp",
    displayOrder: 28,
  },
  {
    slug: "abesh-creations-logo-design",
    title: "Abesh Creations Logo Design",
    year: "2026",
    imageUrl: "/gallery/abesh-creations-logo-design.webp",
    displayOrder: 29,
  },
  {
    slug: "techsprint-4-event-banner-design",
    title: "Techsprint 4.0 Event Banner Design",
    year: "2026",
    imageUrl: "/gallery/techsprint-4-event-banner-design.webp",
    displayOrder: 30,
  },
  {
    slug: "yashoda-ai-digital-passport-mockup",
    title: "Yashoda AI Digital Passport Mockup",
    year: "2026",
    imageUrl: "/gallery/yashoda-ai-digital-passport-mockup.webp",
    displayOrder: 31,
  },
  {
    slug: "lockerbie-forensic-fragment-infographic",
    title: "Lockerbie Forensic Fragment Infographic",
    year: "2026",
    imageUrl: "/gallery/lockerbie-forensic-fragment-infographic.webp",
    displayOrder: 32,
  },
  {
    slug: "freshman-talent-search-grand-finale-poster",
    title: "Freshman Talent Search Grand Finale Poster",
    year: "2026",
    imageUrl: "/gallery/freshman-talent-search-grand-finale-poster.webp",
    displayOrder: 33,
  },
];

export const channelVideoSeedData: ChannelVideoSeed[] = [
  {
    slug: "video-obc7-u1x7nc",
    title: "Channel Video 01",
    embedUrl: "https://www.youtube.com/embed/OBc7-u1X7Nc",
    displayOrder: 1,
  },
  {
    slug: "video-fe5rg6ebbya",
    title: "Channel Video 02",
    embedUrl: "https://www.youtube.com/embed/fE5rg6EBbYA",
    displayOrder: 2,
  },
  {
    slug: "video-bgzjlawbnuq",
    title: "Channel Video 03",
    embedUrl: "https://www.youtube.com/embed/bGZjlawBnuQ",
    displayOrder: 3,
  },
  {
    slug: "video-xvxc79dssmi",
    title: "Channel Video 04",
    embedUrl: "https://www.youtube.com/embed/xVxC79dSSmI",
    displayOrder: 4,
  },
  {
    slug: "video-7m8cj7ei3s",
    title: "Channel Video 05",
    embedUrl: "https://www.youtube.com/embed/-7M8cJ7EI3s",
    displayOrder: 5,
  },
  {
    slug: "video-dphapjuydvc",
    title: "Channel Video 06",
    embedUrl: "https://www.youtube.com/embed/DPhAPJUYdVc",
    displayOrder: 6,
  },
];
