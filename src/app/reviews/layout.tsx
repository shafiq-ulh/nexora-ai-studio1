import type { ReactNode } from 'react';
import { createPageMetadata } from '@/config/metadata';

export const metadata = createPageMetadata({
  title: 'Client Reviews | Sylva Intelligence',
  description:
    'Client reviews for Sylva Intelligence — real outcomes from websites, AI chatbots and automation delivered. Worked with us? Submit your review.',
  path: '/reviews',
});

export default function ReviewsLayout({ children }: { children: ReactNode }) {
  return children;
}
