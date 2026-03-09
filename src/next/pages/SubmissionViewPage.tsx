'use client';

import { Form, type Submission, useFormioContext } from '@formio/react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { getFormUrl, getSubmissionUrl } from '../../formio';
import { readRouteParam } from '../route-params';

export function SubmissionViewPage() {
  const params = useParams<{ id?: string | string[]; submissionId?: string | string[] }>();
  const router = useRouter();
  const { Formio } = useFormioContext();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formId = useMemo(() => readRouteParam(params?.id), [params]);
  const submissionId = useMemo(() => readRouteParam(params?.submissionId), [params]);

  useEffect(() => {
    if (!formId || !submissionId) return;

    setError(null);
    const formio = new Formio(getSubmissionUrl(Formio, formId, submissionId));
    formio
      .loadSubmission()
      .then((loadedSubmission: Submission) => setSubmission(loadedSubmission))
      .catch((err: unknown) => setError(String(err)));
  }, [Formio, formId, submissionId]);

  if (!formId || !submissionId) {
    return (
      <div className="page-container">
        <p className="error-message">Missing form or submission id.</p>
        <button type="button" onClick={() => router.push('/forms')} className="app-btn app-btn--secondary">
          Back to forms
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <p className="error-message">Failed to load submission: {error}</p>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submissions`)}
          className="app-btn app-btn--secondary"
        >
          Back to submissions
        </button>
      </div>
    );
  }

  if (!submission) {
    return <div className="page-container">Loading submission…</div>;
  }

  return (
    <div className="page-container">
      <div className="page-actions page-actions--row">
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}/submissions`)}
          className="app-btn app-btn--secondary"
        >
          ← Back to submissions
        </button>
        <button
          type="button"
          onClick={() => router.push(`/forms/${formId}`)}
          className="app-btn app-btn--secondary"
        >
          Edit form
        </button>
      </div>
      <h1 className="page-title">Submission</h1>
      <Form
        src={getFormUrl(Formio, formId)}
        submission={submission}
        options={{ readOnly: true, noAlerts: true }}
      />
    </div>
  );
}
