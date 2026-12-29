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
      .select('_id name slug capacity capacityUnit')
      .lean();
    const productIds = products.map((product) => product._id);
    const imageRecords = productIds.length
      ? await ProductImage.find({ product: { $in: productIds } })
          .sort({ product: 1, isPrimary: -1, sortOrder: 1, createdAt: 1 })
          .select('product url altText caption')
          .lean()
      : [];

    const imagesByProduct = new Map<
      string,
      Array<{ url: string; altText?: string; caption?: string }>
    >();
    const seenUrlsByProduct = new Map<string, Set<string>>();

    for (const image of imageRecords) {
      const imageUrl = toAbsoluteUrl(image.url);
      if (!imageUrl) continue;
      const key = String(image.product);
      const seen = seenUrlsByProduct.get(key) || new Set<string>();
      if (seen.has(imageUrl)) continue;
      seen.add(imageUrl);
      seenUrlsByProduct.set(key, seen);

      const list = imagesByProduct.get(key) || [];
      list.push({
        url: imageUrl,
        altText: image.altText,
        caption: image.caption,
      });
      imagesByProduct.set(key, list);
    }

    const productEntries = products
      .filter((product) => Boolean(product.slug && !/\s/.test(product.slug)))
      .map((product) => {
        const images = imagesByProduct.get(String(product._id)) || [];
        if (!images.length) return '';
        const productUrl = `${SITE_URL}/products/${encodeURIComponent(product.slug)}`;
        const capacitySuffix =
          product.capacity &&
          !product.name.toLowerCase().includes(product.capacity.toLowerCase())
            ? ` (${product.capacity}${product.capacityUnit && !product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase()) ? ` ${product.capacityUnit}` : ''})`
            : '';

        return [
          '  <url>',
          `    <loc>${escapeXml(productUrl)}</loc>`,
          ...images.map((img, index) => {
            const title = `${product.name}${capacitySuffix} - View ${index + 1} | Bala Enterprise`;
            const caption =
              img.caption?.trim() ||
              img.altText?.trim() ||
              `${product.name}${capacitySuffix} supplied by Bala Enterprise, Bhavnagar, Gujarat`;
            return [
              '    <image:image>',
              `      <image:loc>${escapeXml(img.url)}</image:loc>`,
              `      <image:title>${escapeXml(title)}</image:title>`,
              `      <image:caption>${escapeXml(caption)}</image:caption>`,
              '    </image:image>',
            ].join('\n');
          }),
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
