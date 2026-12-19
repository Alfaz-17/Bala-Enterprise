import type { MetadataRoute } from 'next';
import { connectToDatabase } from '@/lib/mongoose';
import { Product } from '@/models/Product';
import { Category } from '@/models/Category';
import { ProductImage } from '@/models/ProductImage';
import { BlogPost } from '@/models/BlogPost';
import { Project } from '@/models/Project';
import { SITE_URL, toAbsoluteUrl } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/products`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/projects`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/blog`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/shipping`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/warranty`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  try {
    await connectToDatabase();

    const [products, categories, blogPosts, projects] = await Promise.all([
      Product.find({ status: 'active' }).select('_id slug updatedAt').lean(),
      Category.find({ status: 'active' }).select('slug updatedAt imageUrl').lean(),
      BlogPost.find({ status: 'published' })
        .select('slug featuredImage publishedAt updatedAt')
        .lean(),
      Project.find({ status: 'active' }).select('slug updatedAt').lean(),
    ]);

    const productIds = products.map((p) => p._id);
    const productImages = productIds.length
      ? await ProductImage.find({ product: { $in: productIds } })
          .sort({ sortOrder: 1 })
          .select('product url')
          .lean()
      : [];

    const imagesByProduct = new Map<string, string[]>();
    for (const img of productImages) {
      const abs = toAbsoluteUrl(img.url);
      if (!abs) continue;
      const key = String(img.product);
      const list = imagesByProduct.get(key) || [];
      list.push(abs);
      imagesByProduct.set(key, list);
    }

    const productRoutes: MetadataRoute.Sitemap = products
      .filter((p) => Boolean(p.slug && !/\s/.test(p.slug)))
      .map((p) => {
        const images = imagesByProduct.get(String(p._id));
        return {
          url: `${SITE_URL}/products/${encodeURIComponent(p.slug)}`,
          lastModified: p.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.8,
          ...(images && images.length > 0 ? { images } : {}),
        };
      });

    const categoryRoutes: MetadataRoute.Sitemap = categories
      .filter((category) => Boolean(category.slug && !/\s/.test(category.slug)))
      .map((category) => {
        const image = category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null;
        return {
          url: `${SITE_URL}/products/category/${encodeURIComponent(category.slug)}`,
          lastModified: category.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.75,
          ...(image ? { images: [image] } : {}),
        };
      });

    const blogRoutes: MetadataRoute.Sitemap = blogPosts
      .filter((post) => Boolean(post.slug && !/\s/.test(post.slug)))
      .map((post) => {
        const featured = post.featuredImage ? toAbsoluteUrl(post.featuredImage) : null;
        return {
          url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
          lastModified: post.updatedAt || post.publishedAt,
          changeFrequency: 'monthly',
          priority: 0.7,
          ...(featured ? { images: [featured] } : {}),
        };
      });

    const projectRoutes: MetadataRoute.Sitemap = projects
      .filter((proj) => Boolean(proj.slug && !/\s/.test(proj.slug)))
      .map((proj) => ({
        url: `${SITE_URL}/projects/${encodeURIComponent(proj.slug)}`,
        lastModified: proj.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
      }));

    return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes, ...projectRoutes];
  } catch (error) {
    console.error('Error generating dynamic sitemap:', error);
    return staticRoutes;
  }
}
