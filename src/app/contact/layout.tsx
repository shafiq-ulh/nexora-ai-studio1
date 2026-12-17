import type { ReactNode } from 'react';
import { createPageMetadata } from '@/config/metadata';

export const metadata = createPageMetadata({
  title: 'Contact | Sylva Intelligence',
  description:
    'Get in touch with Sylva Intelligence to discuss a website, AI chatbot, automation or a custom AI tool for your business.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
