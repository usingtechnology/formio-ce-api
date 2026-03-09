'use client';

import { FormEdit, useFormioContext } from '@formio/react';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { formEditComponents } from '../../components/formio-components';
import { getFormSaveErrorMessage, isFailedFormSave, markFailedFormSave, saveFormWithProxy } from '../form-edit';

export function FormNewPage() {
  const router = useRouter();
  const { Formio } = useFormioContext();
  const [saveError, setSaveError] = useState<string | null>(null);

  const saveForm = useCallback(async (form: Parameters<NonNullable<Parameters<typeof FormEdit>[0]['saveFormFn']>>[0]) => {
    setSaveError(null);

    try {
      return await saveFormWithProxy(Formio, form);
    } catch (error) {
      const message = getFormSaveErrorMessage(error);
      setSaveError(message);
      return markFailedFormSave(form);
    }
  }, [Formio]);

  return (
    <div className="page-container">
      <div className="page-actions">
        <button type="button" onClick={() => router.push('/forms')} className="app-btn app-btn--secondary">
          ← Back to forms
        </button>
      </div>
      <h1 className="page-title">Create form</h1>
      {saveError && <p className="error-message">Failed to save form: {saveError}</p>}
      <FormEdit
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
