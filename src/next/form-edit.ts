'use client';

import type { FormEdit } from '@formio/react';
import { getFormsUrl, type FormioLike } from '../formio';

type SaveFormFn = NonNullable<Parameters<typeof FormEdit>[0]['saveFormFn']>;
export type EditableForm = Parameters<SaveFormFn>[0];
export type SavedFormResult = EditableForm & { __saveFailed?: true };
type FormioCtor = FormioLike & (new (src: string) => { saveForm: (form: EditableForm) => Promise<EditableForm> });

function parseJsonMessage(value: string): string | null {
  try {
    const parsed = JSON.parse(value) as { message?: string; error?: string };
    if (typeof parsed?.message === 'string' && parsed.message) {
      return parsed.message;
    }
    if (typeof parsed?.error === 'string' && parsed.error) {
      return parsed.error;
    }
  } catch {
    // ignore
  }

  return null;
}

export function getFormSaveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message && error.message !== '[object Object]') {
    const directJsonMessage = parseJsonMessage(error.message);
    if (directJsonMessage) {
      return directJsonMessage;
    }

    const prefixedJsonMatch = error.message.match(/^Formio API \d+:\s*(\{.*\})$/);
    if (prefixedJsonMatch) {
      return parseJsonMessage(prefixedJsonMatch[1]) || error.message;
    }

    return error.message;
  }

  if (typeof error === 'string' && error) {
    return error;
  }

  const candidate = error as {
    error?: string;
    message?: string;
    body?: string;
    details?: { message?: string };
  };

  if (typeof candidate?.error === 'string' && candidate.error) {
    return parseJsonMessage(candidate.error) || candidate.error;
  }

  if (typeof candidate?.message === 'string' && candidate.message) {
    return parseJsonMessage(candidate.message) || candidate.message;
  }

  if (typeof candidate?.details?.message === 'string' && candidate.details.message) {
    return candidate.details.message;
  }

  if (typeof candidate?.body === 'string' && candidate.body) {
    return parseJsonMessage(candidate.body) || candidate.body;
  }

  return 'Failed to save form. Check the required fields and try again.';
}

export async function saveFormWithProxy(
  Formio: FormioCtor,
  form: EditableForm
): Promise<EditableForm> {
  const formio = new Formio(getFormsUrl(Formio));
  return formio.saveForm(form);
}

export function markFailedFormSave(form: EditableForm): SavedFormResult {
  return { ...form, __saveFailed: true };
}

export function isFailedFormSave(form: EditableForm): form is SavedFormResult {
  return (form as SavedFormResult).__saveFailed === true;
}
