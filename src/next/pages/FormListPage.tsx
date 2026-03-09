'use client';

import { FormGrid, type Action, useFormioContext } from '@formio/react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formGridComponents } from '../../components/formio-components';
import { type FormSummary, getFormUrl, getFormsUrl } from '../../formio';

export function FormListPage() {
  const router = useRouter();
  const { Formio } = useFormioContext();
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForms = useCallback(() => {
    setLoading(true);
    setError(null);
    const formio = new Formio(getFormsUrl(Formio));
    formio
      .loadForms({ params: { type: 'form' } })
      .then((data: FormSummary[]) => setForms(data))
      .catch((err: unknown) => setError(String(err)))
      .finally(() => setLoading(false));
  }, [Formio]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const handleDelete = useCallback(async (id: string) => {
    const form = forms.find((entry) => entry._id === id);
    const title = form?.title || form?.name || id;
    if (!window.confirm(`Delete "${title || id}"?`)) return;

    try {
      const formio = new Formio(getFormUrl(Formio, id));
      await formio.deleteForm();
      setForms((prev) => prev.filter((entry) => entry._id !== id));
    } catch (err) {
      window.alert(`Delete failed: ${err}`);
    }
  }, [Formio, forms]);

  const actions = useMemo<Action[]>(
    () => [
      { name: 'Edit', fn: (id) => router.push(`/forms/${id}`) },
      { name: 'Fill', fn: (id) => router.push(`/forms/${id}/submit`) },
      { name: 'Submissions', fn: (id) => router.push(`/forms/${id}/submissions`) },
      { name: 'Delete', fn: (id) => void handleDelete(id) },
    ],
    [handleDelete, router]
  );

  return (
    <div className="page-container form-list-main">
      <div className="form-list-header">
        <h1 className="page-title" style={{ margin: 0 }}>Forms</h1>
        <button
          type="button"
          className="app-btn app-btn--primary"
          onClick={() => router.push('/forms/new')}
        >
          + New form
        </button>
      </div>

      {error && <p className="error-message">Failed to load forms: {error}</p>}

      {loading && !error && <p className="form-list-empty">Loading forms…</p>}

      {!loading && !error && forms.length === 0 && (
        <div className="form-list-empty-state">
          <p>No forms yet.</p>
          <button
            type="button"
            className="app-btn app-btn--primary"
            onClick={() => router.push('/forms/new')}
          >
            Create your first form
          </button>
        </div>
      )}

      {!loading && forms.length > 0 && (
        <FormGrid
          forms={forms}
          actions={actions}
          onFormClick={(id) => router.push(`/forms/${id}`)}
          components={formGridComponents}
        />
      )}
    </div>
  );
}
