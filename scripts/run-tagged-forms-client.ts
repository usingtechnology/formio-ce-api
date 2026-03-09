#!/usr/bin/env npx tsx
import 'dotenv/config';
import { FormioCommunityEditionAPIv5Client, getBaseUrl } from '../server/formio-v5-client.js';

const BASE_URL = process.env.FORMIO_BASE_URL || getBaseUrl();
const DEPLOY_ADMIN_EMAIL = 'formio@localhost.com';
const DEPLOY_ADMIN_PASSWORD = 'formio';
const CLEANUP = process.env.CLEANUP_TAGGED_FORMS === '1';

type FormRecord = {
  _id?: string;
  title?: string;
  name?: string;
  path?: string;
  tags?: string[];
};

type SubmissionRecord = {
  _id?: string;
  data?: Record<string, unknown>;
};

type CreatedForm = {
  form: FormRecord;
  uniqueTag: string;
  submissions: SubmissionRecord[];
};

function hasTag(form: FormRecord, tag: string): boolean {
  return Array.isArray(form.tags) && form.tags.includes(tag);
}

function summarizeForm(form: FormRecord): string {
  return `${form.title ?? form.name ?? form._id ?? 'unknown'} [${(form.tags ?? []).join(', ')}]`;
}

async function getAdminClient(): Promise<FormioCommunityEditionAPIv5Client> {
  const client = new FormioCommunityEditionAPIv5Client({
    baseUrl: BASE_URL,
    username: DEPLOY_ADMIN_EMAIL,
    password: DEPLOY_ADMIN_PASSWORD,
    actor: 'deploy admin',
  });
  await client.login();
  if (!client.getToken()) throw new Error('Deploy admin login did not return a token');
  return client;
}

async function createTaggedForm(
  client: FormioCommunityEditionAPIv5Client,
  sharedTag: string,
  uniqueTag: string,
  index: number
): Promise<CreatedForm> {
  const slug = `tag-demo-${index + 1}-${Date.now()}`;
  const form = (await client.saveForm(
    {
      title: `Tagged Demo ${index + 1}`,
      name: slug,
      path: slug,
      type: 'form',
      tags: [sharedTag, uniqueTag],
      components: [
        { type: 'textfield', key: 'field1', label: 'Field 1', input: true },
        { type: 'textfield', key: 'runTag', label: 'Run Tag', input: true },
        { type: 'textfield', key: 'formTag', label: 'Form Tag', input: true },
      ],
    }
  )) as FormRecord;

  if (!form._id) throw new Error(`Created form missing _id for tag ${uniqueTag}`);

  const submissions: SubmissionRecord[] = [];
  for (let submissionIndex = 1; submissionIndex <= 3; submissionIndex += 1) {
    const submission = (await client.saveSubmission(
      form._id,
      {
        data: {
          field1: `Submission ${submissionIndex} for ${uniqueTag}`,
          runTag: sharedTag,
          formTag: uniqueTag,
        },
      }
    )) as SubmissionRecord;
    submissions.push(submission);
  }

  return { form, uniqueTag, submissions };
}

async function main() {
  const startedAt = Date.now();
  const sharedTag = `tag-experiment-${startedAt}`;
  const uniqueTags = ['alpha', 'beta', 'gamma'].map((tag) => `${sharedTag}-${tag}`);

  console.log('Tagged forms experiment');
  console.log('Base URL:', BASE_URL);
  console.log('Shared run tag:', sharedTag);
  console.log('');

  const client = await getAdminClient();

  console.log('--- Create forms + submissions ---');
  const createdForms: CreatedForm[] = [];
  for (const [index, uniqueTag] of uniqueTags.entries()) {
    const created = await createTaggedForm(client, sharedTag, uniqueTag, index);
    createdForms.push(created);
    console.log('Created form:', summarizeForm(created.form));
    console.log(
      'Submission ids:',
      created.submissions.map((submission) => submission._id).filter(Boolean).join(', ') || '—'
    );
  }
  console.log('');

  console.log('--- List all forms, then client-side filter by tag ---');
  const allForms = (await client.loadForms({ params: { type: 'form', limit: 200 } })) as FormRecord[];
  const formsFromThisRun = allForms.filter((form) => hasTag(form, sharedTag));
  console.log('All forms loaded:', allForms.length);
  console.log('Forms matching shared run tag:', formsFromThisRun.length);
  console.log(formsFromThisRun.map((form) => `- ${summarizeForm(form)}`).join('\n') || '—');
  console.log('');

  console.log('--- Server-side form query by tag ---');
  for (const uniqueTag of uniqueTags) {
    const queried = (await client.loadForms({ params: { type: 'form', tags: uniqueTag, limit: 200 } })) as FormRecord[];
    console.log(`forms?tags=${uniqueTag}:`, queried.length);
    console.log(queried.map((form) => `- ${summarizeForm(form)}`).join('\n') || '—');
  }
  console.log('');

  console.log('--- Filter submissions by form tag ---');
  for (const uniqueTag of uniqueTags) {
    const taggedForms = formsFromThisRun.filter((form) => hasTag(form, uniqueTag));
    const collected: Array<{ formTitle: string; submissionId: string; field1: string }> = [];

    for (const form of taggedForms) {
      if (!form._id) continue;
      const submissions = (await client.loadSubmissions(form._id, { params: { limit: 50 } })) as SubmissionRecord[];
      for (const submission of submissions) {
        collected.push({
          formTitle: form.title ?? form.name ?? form._id,
          submissionId: submission._id ?? 'unknown',
          field1: String(submission.data?.field1 ?? ''),
        });
      }
    }

    console.log(`Submissions for forms tagged ${uniqueTag}:`, collected.length);
    console.log(
      collected.map((submission) => `- ${submission.formTitle}: ${submission.submissionId} (${submission.field1})`).join('\n') || '—'
    );
  }
  console.log('');

  if (CLEANUP) {
    console.log('--- Cleanup ---');
    for (const created of createdForms) {
      if (!created.form._id) continue;
      await client.deleteForm(created.form._id);
      console.log('Deleted form:', created.form._id);
    }
    console.log('');
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
