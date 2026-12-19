import Header from '@/components/public/Header';
import Footer from '@/components/public/Footer';
import StickyMobileCTA from '@/components/public/StickyMobileCTA';
import { getPublicLayoutData } from '@/lib/site-data.server';
import { Toaster } from 'react-hot-toast';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { siteInfo, categories } = await getPublicLayoutData();

  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
      <Header initialSiteInfo={siteInfo} initialCategories={categories} />
      <div className="flex-1 flex flex-col">
        {children}
      </div>
      <Footer initialSiteInfo={siteInfo} />
      <StickyMobileCTA initialSiteInfo={siteInfo} />
      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            background: '#1A1A18',
            color: '#FFFFFF',
            borderRadius: '0px',
            fontSize: '14px',
            border: '1px solid rgba(255,255,255,0.1)',
          },
          success: {
            iconTheme: {
              primary: '#D85A30',
              secondary: '#FFFFFF',
            },
          },
        }}
      />
    </div>
  );
}
