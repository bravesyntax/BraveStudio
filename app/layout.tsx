import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim();
  const candidate = raw
    ? /^https?:\/\//i.test(raw)
      ? raw
      : `https://${raw}`
    : 'https://braves-studio.netlify.app';
  try {
    return new URL(candidate).toString();
  } catch {
    return 'https://braves-studio.netlify.app';
  }
}

const siteUrl = resolveSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'BraveStudio — Open-Source Hinglish Video & Voice Studio',
  description:
    'Turn any topic and brand resources into Hinglish scripts, preview Indian voice models, generate studio audio, and edit & export synced videos.',
  openGraph: {
    title: 'BraveStudio — Open-Source Hinglish Video & Voice Studio',
    description:
      'Turn any topic and brand resources into Hinglish scripts, preview Indian voice models, generate studio audio, and edit & export synced videos.',
    url: siteUrl,
    siteName: 'BraveStudio',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BraveStudio — Open-Source Hinglish Video & Voice Studio',
    description:
      'Turn any topic and brand resources into Hinglish scripts, preview Indian voice models, generate studio audio, and edit & export synced videos.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900"
      >
        {children}
      </body>
    </html>
  );
}
