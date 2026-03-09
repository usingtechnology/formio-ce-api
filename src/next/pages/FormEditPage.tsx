'use client';

import { FormEdit, useFormioContext } from '@formio/react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formEditComponents } from '../../components/formio-components';
import { getFormUrl } from '../../formio';
import { getFormSaveErrorMessage, isFailedFormSave, markFailedFormSave, saveFormWithProxy } from '../form-edit';
import { readRouteParam } from '../route-params';

export function FormEditPage() {
  const params = useParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { Formio } = useFormioContext();
  const [initialForm, setInitialForm] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const formId = useMemo(() => readRouteParam(params?.id), [params]);

  const saveForm = useCallback(async (form: Parameters<NonNullable<Parameters<typeof FormEdit>[0]['saveFormFn']>>[0]) => {
    setSaveError(null);

    try {
      return await saveFormWithProxy(Formio, form);
    } catch (saveFailure) {
      const message = getFormSaveErrorMessage(saveFailure);
      setSaveError(message);
      return markFailedFormSave(form);
    }
  }, [Formio]);

  useEffect(() => {
    if (!formId) return;

    const formio = new Formio(getFormUrl(Formio, formId));
    formio
      .loadForm()
      .then((form: unknown) => setInitialForm(form as Record<string, unknown>))
      .catch((err: unknown) => setError(String(err)));
  }, [Formio, formId]);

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

  if (error) {
    return (
      <div className="page-container">
        <p className="error-message">Failed to load form: {error}</p>
        <button type="button" onClick={() => router.push('/forms')} className="app-btn app-btn--secondary">
          Back to forms
        </button>
      </div>
    );
  }

  if (!initialForm) {
    return <div className="page-container">Loading form…</div>;
  }

  return (
    <div className="page-container">
      <div className="page-actions page-actions--row">
        <button type="button" onClick={() => router.push('/forms')} className="app-btn app-btn--secondary">
          ← Back to forms
        </button>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submit`)}
          className="app-btn app-btn--secondary"
        >
          Fill form
        </button>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submissions`)}
          className="app-btn app-btn--secondary"
        >
          View submissions
        </button>
      </div>
      <h1 className="page-title">Edit form</h1>
      {saveError && <p className="error-message">Failed to save form: {saveError}</p>}
      <FormEdit
        initialForm={initialForm as Parameters<typeof FormEdit>[0]['initialForm']}
        onSaveForm={(form) => {
          if (isFailedFormSave(form)) return;
          router.push('/forms');
        }}
        saveFormFn={saveForm}
        components={formEditComponents}
      />
    </div>
  );
}
