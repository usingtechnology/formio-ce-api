import type { FormGridProps } from '@formio/react';

export type FormioLike = {
  projectUrl?: string;
  baseUrl?: string;
};

export type FormSummary = NonNullable<FormGridProps['forms']>[number];

export function getProjectUrl(Formio: FormioLike): string {
  return Formio.projectUrl || Formio.baseUrl || '';
}

export function getFormsUrl(Formio: FormioLike): string {
  return `${getProjectUrl(Formio)}/form`;
}

export function getFormUrl(Formio: FormioLike, formId: string): string {
  return `${getFormsUrl(Formio)}/${formId}`;
}

export function getSubmissionUrl(Formio: FormioLike, formId: string, submissionId: string): string {
  return `${getFormUrl(Formio, formId)}/submission/${submissionId}`;
}
