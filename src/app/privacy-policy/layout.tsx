import type { ReactNode } from 'react';
import { createPageMetadata } from '@/config/metadata';

export const metadata = createPageMetadata({
  title: 'Privacy Policy | Sylva Intelligence',
  description:
    'How Sylva Intelligence collects, uses and protects the information you share through our website and forms.',
  path: '/privacy-policy',
});

export default function PrivacyPolicyLayout({ children }: { children: ReactNode }) {
  return children;
}
