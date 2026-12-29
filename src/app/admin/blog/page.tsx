'use client';

import { useState, useEffect } from 'react';
import AdminCrudTable from '@/components/admin/AdminCrudTable';

interface BlogRow {
  _id: string;
  title: string;
  slug: string;
  status: string;
  publishedAt?: string;
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadPosts() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/blog?all=true&limit=200', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || `Failed to load blog posts (${res.status})`);
      }
      setPosts(json.data?.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load blog posts');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function handleDelete(id: string) {
    const post = posts.find((p) => p._id === id);
    if (!post) return;
    const res = await fetch(`/api/blog/${post.slug}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Failed to delete blog post');
    }
    setPosts((prev) => prev.filter((p) => p._id !== id));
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
          onClick={loadPosts}
          className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold uppercase tracking-wider"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <AdminCrudTable
      title="Blog Posts"
      createHref="/admin/blog/new"
      editHref={(row) => `/admin/blog/${row._id}/edit`}
      onDelete={handleDelete}
      columns={[
        { header: 'Title', accessor: 'title' },
        { header: 'Slug', accessor: 'slug', className: 'text-muted-foreground' },
        {
          header: 'Status',
          accessor: (row) => (
            <span
              className={`text-xs px-2 py-0.5 font-medium ${
                row.status === 'published'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {row.status}
            </span>
          ),
          className: 'w-28',
        },
        {
          header: 'Published',
          accessor: (row) =>
            row.publishedAt
              ? new Date(row.publishedAt).toLocaleDateString()
              : '—',
          className: 'w-32',
        },
      ]}
      data={posts}
    />
  );
}
