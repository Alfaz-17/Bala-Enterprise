import TestimonialForm from '@/components/admin/TestimonialForm';

export default function NewTestimonialPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-8">
        New Testimonial
      </h1>
      <TestimonialForm mode="create" />
    </div>
  );
}
