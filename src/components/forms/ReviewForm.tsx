"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Layout';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { services } from '@/config/services';

const reviewSchema = z.object({
  fullName: z.string().min(2, 'Your name is required'),
  rating: z.enum(['5', '4', '3', '2', '1'], { error: 'Please select a rating' }),
  company: z.string().optional(),
  role: z.string().optional(),
  service: z.string().min(1, 'Please tell us what you worked on'),
  review: z.string().min(20, 'Please share a few more details'),
  email: z.union([z.string().email('Invalid email address'), z.literal('')]).optional(),
});

type ReviewValues = z.infer<typeof reviewSchema>;

export function ReviewForm() {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: '5', email: '' },
  });

  const onSubmit = async (data: ReviewValues) => {
    setIsSubmitting(true);
    try {
      const body = new URLSearchParams();
      body.append('form-name', 'review-submission');
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          body.append(key, String(value));
        }
      });

      const response = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      if (!response.ok) {
        throw new Error(`Submission failed with status ${response.status}`);
      }
      setIsSubmitted(true);
    } catch (error) {
      console.error(error);
      alert('Something went wrong while submitting your review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <Container className="max-w-2xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-sm border border-gold/50 p-10 text-center"
        >
          <div className="w-16 h-16 bg-gold/20 text-gold rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="text-2xl font-serif mb-3">Thank You</h2>
          <p className="text-[#A2A9B3] mb-2 leading-relaxed">
            Your review has been received. We read every review personally and publish the best
            ones on this page with your name and role.
          </p>
          <p className="text-[#A2A9B3] text-sm leading-relaxed">
            Reviews appear on the site after we verify the details of your project.
          </p>
        </motion.div>
      </Container>
    );
  }

  const inputClass =
    'w-full bg-[#080B10] border border-white/10 p-3 text-white focus:border-gold outline-none transition-colors';

  return (
    <Container className="max-w-2xl">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="glass rounded-sm border border-white/10 p-8 md:p-10 space-y-6"
      >
        <input type="hidden" name="form-name" value="review-submission" />
        <input type="text" name="bot-field" style={{ display: 'none' }} />

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-[#A2A9B3]">Your Name *</label>
            <input {...register('fullName')} className={inputClass} placeholder="John Doe" />
            {errors.fullName && <p className="text-red-400 text-xs">{errors.fullName.message}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#A2A9B3]">Business / Company</label>
            <input {...register('company')} className={inputClass} placeholder="Acme Corp." />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-[#A2A9B3]">Your Role</label>
            <input {...register('role')} className={inputClass} placeholder="Owner" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#A2A9B3]">Your Rating *</label>
            <select {...register('rating')} className={`${inputClass} appearance-none`}>
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Good</option>
              <option value="3">3 - Average</option>
              <option value="2">2 - Fair</option>
              <option value="1">1 - Poor</option>
            </select>
            {errors.rating && <p className="text-red-400 text-xs">{errors.rating.message}</p>}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm text-[#A2A9B3]">What did you work on? *</label>
          <select {...register('service')} className={`${inputClass} appearance-none`}>
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service.title} value={service.title}>
                {service.title}
              </option>
            ))}
            <option value="Other">Other</option>
          </select>
          {errors.service && <p className="text-red-400 text-xs">{errors.service.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm text-[#A2A9B3]">Your Review *</label>
          <textarea
            {...register('review')}
            rows={4}
            className={inputClass}
            placeholder="Tell us what it was like to work with us, and what changed for your business..."
          />
          {errors.review && <p className="text-red-400 text-xs">{errors.review.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm text-[#A2A9B3]">Email (optional - so we can verify &amp; follow up)</label>
          <input
            {...register('email')}
            type="email"
            className={inputClass}
            placeholder="you@example.com"
          />
          {errors.email && <p className="text-red-400 text-xs">{errors.email.message}</p>}
        </div>

        <div className="pt-2">
          <Button variant="primary" type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Submit Review'}
          </Button>
        </div>
      </form>
    </Container>
  );
}
