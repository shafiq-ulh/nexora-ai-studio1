import type { ReactNode } from 'react';
import { createPageMetadata } from '@/config/metadata';

export const metadata = createPageMetadata({
  title: 'About | Sylva Intelligence',
  description:
    'Meet Shafiq Ullah, the independent founder behind Sylva Intelligence, and learn how we build practical AI and digital solutions.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: ReactNode }) {
  return children;
}
