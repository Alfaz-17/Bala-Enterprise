import type { Metadata } from 'next';
import AdminSessionProvider from '@/components/admin/SessionProvider';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { AdminToaster } from '@/components/admin/AdminToaster';

export const metadata: Metadata = {
  title: 'Admin | Bala Enterprise',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminSessionProvider>
      <div className="min-h-screen bg-secondary">
        <AdminSidebar />
        <main className="lg:ml-64 min-h-screen">
          <div className="p-6 lg:p-8">{children}</div>
        </main>
      </div>
      <AdminToaster />
    </AdminSessionProvider>
  );
}
