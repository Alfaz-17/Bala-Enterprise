import { connectToDatabase } from '@/lib/mongoose';
import { SiteSettings } from '@/models/SiteSettings';
import { Category } from '@/models/Category';
import {
  buildPublicSiteInfo,
  stripPrivateSiteInfo,
  type PublicCategoryNavItem,
  type PublicLayoutSiteInfo,
} from '@/lib/site-config';

export async function getSiteSettingsMap(): Promise<Record<string, string>> {
  try {
    await connectToDatabase();
    const settings = await SiteSettings.find().lean();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.settingKey] = s.settingValue;
    }
    return settingsMap;
  } catch (error) {
    console.error('Failed to load site settings:', error);
    return {};
  }
}

export async function getPublicLayoutData(): Promise<{
  siteInfo: PublicLayoutSiteInfo;
  categories: PublicCategoryNavItem[];
}> {
  try {
    await connectToDatabase();
    const [settings, categories] = await Promise.all([
      SiteSettings.find().lean(),
      Category.find({ status: 'active' }).sort({ sortOrder: 1 }).select('name slug').lean(),
    ]);

    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.settingKey] = s.settingValue;
    }

    return {
      siteInfo: stripPrivateSiteInfo(buildPublicSiteInfo(settingsMap)),
      categories: categories.map((c) => ({
        name: c.name,
        slug: c.slug,
      })),
    };
  } catch (error) {
    console.error('Failed to load public layout data:', error);
    return {
      siteInfo: stripPrivateSiteInfo(buildPublicSiteInfo({})),
      categories: [],
    };
  }
}
