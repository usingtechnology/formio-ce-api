'use client';

import { useFormioContext } from '@formio/react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getFormUrl } from '../../formio';
import { readRouteParam } from '../route-params';

const PAGE_SIZE = 10;

type Submission = { _id: string; data: Record<string, unknown>; created?: string };
type FormComponent = { key: string; label?: string; type?: string; tableView?: boolean; components?: FormComponent[] };

function collectColumns(components: FormComponent[]): { key: string; label: string }[] {
  const cols: { key: string; label: string }[] = [];

  function walk(items: FormComponent[]) {
    for (const component of items) {
      if (component.type === 'button') continue;
      if (Object.prototype.hasOwnProperty.call(component, 'tableView') && !component.tableView) continue;
      if (component.key) cols.push({ key: component.key, label: component.label || component.key });
      if (component.components) walk(component.components);
    }
  }

  walk(components);
  return cols;
}

function cellString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function formatCreated(iso?: string): string {
  if (!iso) return '';

  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function FormSubmissionsPage() {
  const params = useParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { Formio } = useFormioContext();
  const formId = useMemo(() => readRouteParam(params?.id), [params]);

  const [columns, setColumns] = useState<{ key: string; label: string }[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!formId) return;

    const formio = new Formio(getFormUrl(Formio, formId));
    formio
      .loadForm()
      .then((form: { components?: FormComponent[] }) => {
        setColumns(form.components ? collectColumns(form.components) : []);
      })
      .catch(() => setColumns([]));
  }, [Formio, formId]);

  const loadPage = useCallback((nextPage: number) => {
    if (!formId) return;

    setLoading(true);
    setError(null);

    const skip = (nextPage - 1) * PAGE_SIZE;
    const formio = new Formio(getFormUrl(Formio, formId));
    formio
      .loadSubmissions({ params: { limit: PAGE_SIZE, skip } })
      .then((data: Submission[]) => {
        setSubmissions(data);
        setHasMore(data.length === PAGE_SIZE);
      })
      .catch((err: unknown) => setError(String(err)))
      .finally(() => setLoading(false));
  }, [Formio, formId]);

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const goPage = (nextPage: number) => {
    setPage(nextPage);
    loadPage(nextPage);
  };

  if (!formId) {
    return (
      <div className="page-container">
        <p className="error-message">Missing form id.</p>
        <button type="button" onClick={() => router.push('/forms')} className="app-btn app-btn--secondary">
          Back to forms
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-actions page-actions--row">
        <button type="button" onClick={() => router.push(`/forms/${formId}`)} className="app-btn app-btn--secondary">
          ← Back to form
        </button>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submit`)}
          className="app-btn app-btn--secondary"
        >
          Fill form
        </button>
      </div>
      <h1 className="page-title">Submissions</h1>

      {error && <p className="error-message">{error}</p>}

      {loading && <p className="form-list-empty">Loading…</p>}

      {!loading && !error && submissions.length === 0 && (
        <p className="form-list-empty-state">No submissions yet.</p>
      )}

      {!loading && submissions.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                {columns.map((column) => <th key={column.key} className="fw-semibold">{column.label}</th>)}
                <th className="fw-semibold">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((submission) => (
                <tr
                  key={submission._id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => router.push(`/forms/${formId}/submissions/${submission._id}`)}
                >
                  {columns.map((column) => (
                    <td key={column.key}>{cellString(submission.data?.[column.key])}</td>
                  ))}
                  <td className="text-muted" style={{ fontSize: '0.85rem' }}>{formatCreated(submission.created)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (submissions.length > 0 || page > 1) && (
        <nav aria-label="Page navigation" className="mt-3">
          <ul className="pagination mb-0">
            <li className={`page-item${page === 1 ? ' disabled' : ''}`}>
              <button type="button" className="page-link" onClick={() => goPage(page - 1)} disabled={page === 1}>Prev</button>
            </li>
            <li className="page-item active">
              <span className="page-link">{page}</span>
            </li>
            <li className={`page-item${!hasMore ? ' disabled' : ''}`}>
              <button type="button" className="page-link" onClick={() => goPage(page + 1)} disabled={!hasMore}>Next</button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
