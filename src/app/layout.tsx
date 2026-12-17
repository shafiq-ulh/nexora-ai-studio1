import './globals.css';
import type { Metadata } from 'next';
import Script from 'next/script';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { ChatWidget } from '@/components/ChatWidget';
import { StructuredData } from '@/components/StructuredData';
import { siteConfig } from '@/config/siteConfig';
import { Inter, Playfair_Display } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });

const siteTitle = `${siteConfig.agencyName} | ${siteConfig.agencyTagline}`;
const siteDescription =
  'An independent AI and digital solutions studio building intelligent websites, AI chatbots, automation and custom tools for modern businesses.';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.websiteURL),
  title: siteTitle,
  description: siteDescription,
  applicationName: siteConfig.agencyName,
  authors: [{ name: siteConfig.founderName }],
  creator: siteConfig.founderName,
  publisher: siteConfig.agencyName,
  keywords: [
    'AI agency',
    'AI automation',
    'AI chatbots',
    'website development',
    'custom AI tools',
    'business automation',
    'Sylva Intelligence',
  ],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteConfig.websiteURL,
    siteName: siteConfig.agencyName,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cfToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfair.variable} font-sans antialiased bg-transparent text-white`}>
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden live-bg-base">
          <div className="absolute inset-0 live-bg-aurora" />
          <div className="absolute inset-0">
            <div className="absolute top-1/3 -left-24 w-96 h-96 bg-gold/10 blur-[130px] rounded-full animate-floaty" />
            <div className="absolute bottom-10 -right-24 w-96 h-96 bg-secondary-accent/10 blur-[130px] rounded-full animate-floaty" />
          </div>
          <div className="absolute inset-0 noise" />
          <div className="absolute -top-48 left-1/2 h-[46rem] w-[46rem] -translate-x-1/2 rounded-full bg-gold/[0.06] blur-[150px] animate-glow" />
          <div className="absolute -bottom-56 right-0 h-[40rem] w-[40rem] rounded-full bg-secondary-accent/[0.05] blur-[150px]" />
          <div className="absolute inset-0 noise" />
        </div>
        <StructuredData />
        <Header />
        <main className="pt-20 min-h-screen">
          {children}
        </main>
        <Footer />
        <WhatsAppButton />
        <ChatWidget />
        {cfToken ? (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="afterInteractive"
            data-cf-beacon={JSON.stringify({ token: cfToken })}
          />
        ) : null}
      </body>
    </html>
  );
}
