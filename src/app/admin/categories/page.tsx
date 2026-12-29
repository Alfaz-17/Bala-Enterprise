'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminCrudTable from '@/components/admin/AdminCrudTable';

interface CategoryRow {
  _id: string;
  name: string;
  slug: string;
  status: string;
  sortOrder: number;
  imageUrl?: string;
  imageAltText?: string;
}

export default function AdminCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/categories?all=true', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || `Failed to load categories (${res.status})`);
      }
      setCategories(json.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    const cat = categories.find((c) => c._id === id);
    if (!cat) return;
    
    const res = await fetch(`/api/categories/${cat.slug}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Failed to delete category');
    }
    
    setCategories((prev) => prev.filter((c) => c._id !== id));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-300 bg-red-50 p-6 space-y-3">
        <p className="text-sm font-medium text-red-800">{error}</p>
        <button
          type="button"
          onClick={fetchCategories}
          className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold uppercase tracking-wider"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <AdminCrudTable
      title="Categories"
      createHref="/admin/categories/new"
      editHref={(row) => `/admin/categories/${row._id}/edit`}
      onDelete={handleDelete}
      columns={[
        {
          header: 'Image',
          accessor: (row) => (
            row.imageUrl ? (
              <div className="relative w-10 h-10 bg-muted overflow-hidden border border-border">
                <img
                  src={row.imageUrl}
                  alt={row.imageAltText || `${row.name} category image`}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-10 h-10 bg-muted border border-border flex items-center justify-center text-[10px] text-muted-foreground">
                No Image
              </div>
            )
          ),
          className: 'w-16',
        },
        { header: 'Name', accessor: 'name' },
        { header: 'Slug', accessor: 'slug', className: 'text-muted-foreground' },
        {
          header: 'Status',
          accessor: (row) => (
            <span
              className={`text-xs px-2 py-0.5 font-medium ${
                row.status === 'active'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {row.status}
            </span>
          ),
        },
        { header: 'Order', accessor: 'sortOrder', className: 'w-20' },
      ]}
      data={categories}
    />
  );
}
