import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { features, getFeatureBySlug } from '@/lib/features';
import { FeatureDetail } from '@/components/features/feature-detail';

interface FeaturePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return features.map(feature => ({
    slug: feature.slug,
  }));
}

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);

  if (!feature) {
    return { title: 'Feature Not Found' };
  }

  return {
    title: `${feature.title} — Blue-Collar AI`,
    description: feature.tagline,
    keywords: [feature.title.toLowerCase(), 'blue-collar ai', 'trade', 'AI', feature.slug],
  };
}

export default async function FeaturePage({ params }: FeaturePageProps) {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);

  if (!feature) {
    notFound();
  }

  return <FeatureDetail slug={slug} />;
}
