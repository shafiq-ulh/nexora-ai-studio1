export const siteConfig = {
  agencyName: 'SYLVA INTELLIGENCE',
  agencyTagline: 'Intelligence That Moves Business Forward.',
  founderName: 'Shafiq Ullah',
  founderTitle: 'CEO / Founder',
  founderBio: 'I\'m passionate about modern web technologies, artificial intelligence, and building digital solutions that solve real business problems. My focus is helping businesses strengthen their online presence, simplify repetitive operations, and explore practical opportunities through AI and automation.',
  founderPhoto: '/images/founder.jpeg',
  logoMarkURL: '/logos/sylva-mark-256.png',
  businessEmail: 'shafiqulh246@gmail.com',
  whatsappNumber: '923469748031',
  personalWhatsAppNumber: '923419295071',
  instagramURL: 'https://www.instagram.com/shafiiq.dev/',
  facebookURL: 'https://www.facebook.com/dev.shafiq01/',
  linkedinURL: 'https://www.linkedin.com/in/shafiq-ullah-/',
  heroVideoURL: '/videos/hero-bg.mp4',
  videoPosterURL: '/images/hero-bg2.jpg',
  profileIntroductionVideo: '/videos/intro.mp4',
  timezone: 'UTC',
  websiteURL:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'https://nexora-ai-studio1.netlify.app',
  colors: {
    primaryBg: '#080B10',
    secondaryBg: '#10151D',
    cardBg: '#141B24',
    primaryText: '#F5F5F2',
    secondaryText: '#A2A9B3',
    goldAccent: '#C9A96E',
    secondaryAccent: '#8EAAAD',
    border: 'rgba(255,255,255,0.10)',
  }
};
