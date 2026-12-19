import { permanentRedirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function LegacyCategoryPage({ params }: PageProps) {
  const { slug } = await params;
  permanentRedirect(`/products/category/${slug}`);
}
