'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import TestimonialForm, {
  type TestimonialFormInitialData,
} from '@/components/admin/TestimonialForm';

export default function EditTestimonialPage() {
  const params = useParams();
  const id = params.id as string;

  const [initialData, setInitialData] =
    useState<TestimonialFormInitialData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetch(`/api/testimonials/${id}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && json.data) {
          setInitialData(json.data);
        } else {
          toast.error('Failed to load testimonial details');
        }
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) toast.error('Error loading testimonial details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Loading testimonial details...
      </div>
    );
  }

  if (!initialData) {
    return (
      <div className="p-8 text-center text-red-700">
        Testimonial not found.
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-8">
        Edit Testimonial
      </h1>
      <TestimonialForm mode="edit" initialData={initialData} />
    </div>
  );
}
