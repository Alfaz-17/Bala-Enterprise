import { connectToDatabase } from '@/lib/mongoose';
import { SITE_URL, toAbsoluteUrl } from '@/lib/site-config';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';

export const dynamic = 'force-dynamic';

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export async function GET() {
  try {
    await connectToDatabase();

    const products = await Product.find({ status: 'active' })
      .select('_id slug')
      .lean();
    const productIds = products.map((product) => product._id);
    const imageRecords = productIds.length
      ? await ProductImage.find({ product: { $in: productIds } })
          .sort({ product: 1, sortOrder: 1, createdAt: 1 })
          .select('product url')
          .lean()
      : [];

    const imagesByProduct = new Map<string, Set<string>>();
    for (const image of imageRecords) {
      const imageUrl = toAbsoluteUrl(image.url);
      if (!imageUrl) continue;
      const key = String(image.product);
      const urls = imagesByProduct.get(key) || new Set<string>();
      urls.add(imageUrl);
      imagesByProduct.set(key, urls);
    }

    const productEntries = products
      .filter((product) => Boolean(product.slug && !/\s/.test(product.slug)))
      .map((product) => {
        const images = [...(imagesByProduct.get(String(product._id)) || [])];
        if (!images.length) return '';
        const productUrl = `${SITE_URL}/products/${encodeURIComponent(product.slug)}`;
        return [
          '  <url>',
          `    <loc>${escapeXml(productUrl)}</loc>`,
          ...images.map((imageUrl) => [
            '    <image:image>',
            `      <image:loc>${escapeXml(imageUrl)}</image:loc>`,
            '    </image:image>',
          ].join('\n')),
          '  </url>',
        ].join('\n');
      })
      .filter(Boolean);

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...productEntries,
      '</urlset>',
    ].join('\n');

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error generating image sitemap:', error);
    return new Response('Unable to generate image sitemap', { status: 500 });
  }
}
