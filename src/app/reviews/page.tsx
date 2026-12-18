"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Section, Container } from '@/components/ui/Layout';
import { Testimonials } from '@/components/Testimonials';
import { ReviewForm } from '@/components/forms/ReviewForm';

export default function ReviewsPage() {
  return (
    <div className="bg-transparent">
      <Section className="pt-24 md:pt-32 pb-4">
        <Container className="text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl mx-auto"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-5">Reviews</p>
            <h1 className="text-4xl md:text-5xl font-serif leading-tight mb-6 text-balance">
              Client Reviews
            </h1>
            <p className="text-[#A2A9B3] text-lg leading-relaxed">
              We&apos;re proud of the work we ship. Here&apos;s what clients say after launch - and
              if you&apos;ve worked with us, we&apos;d love to hear from you below.
            </p>
          </motion.div>
        </Container>
      </Section>

      <Testimonials compact />

      <Section className="py-16 md:py-24">
        <div className="mb-10 text-center">
          <h2 className="text-2xl md:text-3xl font-serif mb-3">Worked with us?</h2>
          <p className="text-[#A2A9B3] text-sm max-w-md mx-auto">
            Tell us about your experience. Every review is read personally and the best ones are
            published here.
          </p>
        </div>
        <ReviewForm />
      </Section>
    </div>
  );
}
