'use client';

import { Form, useFormioContext } from '@formio/react';
import { useParams, useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { getFormUrl } from '../../formio';
import { readRouteParam } from '../route-params';

export function FormRenderPage() {
  const params = useParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { Formio } = useFormioContext();
  const formId = useMemo(() => readRouteParam(params?.id), [params]);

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
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}`)}
          className="app-btn app-btn--secondary"
        >
          ← Back to form
        </button>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submissions`)}
          className="app-btn app-btn--secondary"
        >
          View submissions
        </button>
      </div>
      <h1 className="page-title">Fill form</h1>
      <Form
        src={getFormUrl(Formio, formId)}
        onSubmitDone={(submission) => {
          const submissionId = typeof submission._id === 'string' ? submission._id : null;
          if (submissionId) {
            router.push(`/forms/${formId}/submissions/${submissionId}`);
            return;
          }
          router.push(`/forms/${formId}/submissions`);
        }}
      />
    </div>
  );
}
