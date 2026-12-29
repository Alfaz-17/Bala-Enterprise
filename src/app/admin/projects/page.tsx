'use client';

import { useState, useEffect } from 'react';
import AdminCrudTable from '@/components/admin/AdminCrudTable';

interface ProjectRow {
  _id: string;
  title: string;
  slug: string;
  industryType?: string;
  location?: string;
  status: string;
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadProjects() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/projects?all=true&limit=200', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || `Failed to load projects (${res.status})`);
      }
      setProjects(json.data?.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function handleDelete(id: string) {
    const proj = projects.find((p) => p._id === id);
    if (!proj) return;
    const res = await fetch(`/api/projects/${proj.slug}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Failed to delete project');
    }
    setProjects((prev) => prev.filter((p) => p._id !== id));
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
          onClick={loadProjects}
          className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold uppercase tracking-wider"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <AdminCrudTable
      title="Projects"
      createHref="/admin/projects/new"
      editHref={(row) => `/admin/projects/${row._id}/edit`}
      onDelete={handleDelete}
      columns={[
        { header: 'Title', accessor: 'title' },
        { header: 'Industry', accessor: 'industryType' },
        { header: 'Location', accessor: 'location' },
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
          className: 'w-24',
        },
      ]}
      data={projects}
    />
  );
}
