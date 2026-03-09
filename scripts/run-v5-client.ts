#!/usr/bin/env npx tsx
/**
 * Formio CE v5 client: setup (deploy admin → second admin + user), second admin
 * creates one form and runs forms/submissions + actions; user runs the same calls
 * against that form. No revision APIs (vanilla CE does not support them).
 *
 * Usage: npx tsx scripts/run-v5-client.ts
 */

process.env.FORMIO_BASE_URL = process.env.FORMIO_BASE_URL || 'http://localhost:3331';

import { FormioCommunityEditionAPIv5Client } from '../server/formio-v5-client.js';

const BASE_URL = process.env.FORMIO_BASE_URL!;
const DEPLOY_ADMIN_EMAIL = 'formio@localhost.com';
const DEPLOY_ADMIN_PASSWORD = 'formio';
const SCRIPT_USER_PASSWORD = 'ScriptPass123!';

export let secondAdmin: { email: string; password: string } | null = null;
export let createdUser: { email: string; password: string } | null = null;

async function main() {
  console.log('Formio CE v5 client');
  console.log('Base URL:', BASE_URL);
  console.log('');

  // --- Setup: deploy admin ---
  console.log('--- Setup ---');
  console.log('Create admin and login (deploy admin).');
  const deployAdminClient = new FormioCommunityEditionAPIv5Client({
    baseUrl: BASE_URL,
    username: DEPLOY_ADMIN_EMAIL,
    password: DEPLOY_ADMIN_PASSWORD,
    actor: 'deploy admin',
  });
  await deployAdminClient.login();
  if (!deployAdminClient.getToken()) {
    console.error('Deploy admin login failed');
    process.exit(1);
  }
  console.log('');

  console.log('Create user (deploy admin).');
  secondAdmin = { email: `admin-${Date.now()}@example.com`, password: SCRIPT_USER_PASSWORD };
  const adminResult = await deployAdminClient.createAdmin({ email: secondAdmin.email, password: secondAdmin.password });
  if (!adminResult.ok) {
    console.error('createAdmin failed:', adminResult.status, adminResult.body.slice(0, 200));
    process.exit(1);
  }

  createdUser = { email: `user-${Date.now()}@example.com`, password: SCRIPT_USER_PASSWORD };
  const userResult = await deployAdminClient.createUser({ email: createdUser.email, password: createdUser.password });
  if (!userResult.ok) {
    console.error('createUser failed:', userResult.status, userResult.body.slice(0, 200));
    process.exit(1);
  }
  console.log('');

  console.log('Second admin login.');
  const client = new FormioCommunityEditionAPIv5Client({
    baseUrl: BASE_URL,
    username: secondAdmin.email,
    password: secondAdmin.password,
    actor: 'second admin',
  });
  await client.login();
  console.log('');

  console.log('User login.');
  const userClient = new FormioCommunityEditionAPIv5Client({
    baseUrl: BASE_URL,
    username: createdUser.email,
    password: createdUser.password,
    actor: 'user',
  });
  await userClient.login();
  console.log('');

  let authenticatedRoleId: string | null = null;
  try {
    const roles = await client.loadRoles();
    const authenticated = roles.find(
      (r) => (r.name && r.name.toLowerCase() === 'authenticated') || (r.title && r.title.toLowerCase() === 'authenticated')
    );
    if (authenticated) authenticatedRoleId = authenticated._id;
  } catch {
    // ignore
  }

  const submissionAccess =
    authenticatedRoleId != null
      ? [
          { type: 'create_own' as const, roles: [authenticatedRoleId] },
          { type: 'read_own' as const, roles: [authenticatedRoleId] },
          { type: 'update_own' as const, roles: [authenticatedRoleId] },
          { type: 'delete_own' as const, roles: [authenticatedRoleId] },
        ]
      : undefined;

  const slug = `v5-demo-${Date.now()}`;

  console.log('--- Forms + submissions (second admin) ---');
  console.log('Create form → create 3 submissions → load form → load submissions.');
  console.log('');

  const form = await client.saveForm({
    title: 'Demo form',
    name: slug,
    path: slug,
    type: 'form',
    components: [{ type: 'textfield', key: 'field1', label: 'Field 1' }],
    ...(submissionAccess && { submissionAccess }),
  });
  const formId = form._id;

  const s1 = await client.saveSubmission(formId, {
    data: { field1: 'First submission' },
  } as { data: Record<string, string> });
  const s2 = await client.saveSubmission(formId, {
    data: { field1: 'Second submission' },
  } as { data: Record<string, string> });
  const s3 = await client.saveSubmission(formId, {
    data: { field1: 'Third submission' },
  } as { data: Record<string, string> });

  const loadedForm = await client.loadForm(formId);
  const allSubs = await client.loadSubmissions(formId, { params: { limit: 10 } });

  console.log('Form:', loadedForm?.title ?? formId);
  console.log('Submissions created (ids):', [s1._id, s2._id, s3._id].filter(Boolean).join(', ') || '—');
  console.log('Submissions read (ids):', allSubs.map((s: { _id?: string }) => s._id).filter(Boolean).join(', ') || '—');
  console.log('');

  // --- Actions (second admin) ---
  console.log('--- Actions (second admin) ---');
  console.log('Operations: availableActions, actionInfo(save), loadActions, submissionExists, exportSubmissions.');
  console.log('');

  let actionsSummary = '—';
  try {
    const available = await client.availableActions(formId);
    const actionNames = available.map((a: { name?: string }) => a.name).filter(Boolean);
    actionsSummary = actionNames.length ? actionNames.join(', ') : '—';
  } catch {
    // ignore
  }
  let actionInfoTitle = '—';
  try {
    const info = await client.actionInfo(formId, 'save');
    actionInfoTitle = info?.title ?? info?.name ?? '—';
  } catch {
    // ignore
  }
  let actionsCount = 0;
  try {
    const actions = await client.loadActions(formId);
    actionsCount = Array.isArray(actions) ? actions.length : 0;
  } catch {
    // ignore
  }

  const existsResult = await client.submissionExists(formId, { params: { 'data.field1': 'Second submission' } });
  let exportCount: number | null = null;
  try {
    const exported = await client.exportSubmissions(formId, { format: 'json' });
    if (Array.isArray(exported)) exportCount = exported.length;
    else if (exported && typeof exported === 'object' && Array.isArray((exported as { data?: unknown[] }).data)) {
      exportCount = (exported as { data: unknown[] }).data.length;
    }
  } catch {
    // ignore
  }

  console.log('availableActions:', actionsSummary);
  console.log('actionInfo(save):', actionInfoTitle);
  console.log('loadActions:', actionsCount, 'action(s)');
  console.log('submissionExists(by data.field1):', existsResult ? `found ${existsResult._id}` : 'not found');
  console.log('exportSubmissions:', exportCount != null ? `${exportCount} row(s)` : '—');
  console.log('');

  // --- User: same calls as second admin (using form created by second admin) ---
  console.log('--- Forms + submissions (user, same form) ---');
  console.log('Same operations as second admin: load form → create 3 submissions → load form → load submissions.');
  console.log('');

  let userFormTitle: string | null = null;
  try {
    const uForm = await userClient.loadForm(formId);
    userFormTitle = uForm?.title ?? null;
  } catch (err) {
    console.log('loadForm failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let userCreatedIds: string[] = [];
  try {
    const u1 = await userClient.saveSubmission(formId, { data: { field1: 'User first' } } as { data: Record<string, string> });
    const u2 = await userClient.saveSubmission(formId, { data: { field1: 'User second' } } as { data: Record<string, string> });
    const u3 = await userClient.saveSubmission(formId, { data: { field1: 'User third' } } as { data: Record<string, string> });
    userCreatedIds = [u1._id, u2._id, u3._id].filter(Boolean);
  } catch (err) {
    console.log('saveSubmission failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  try {
    const uForm2 = await userClient.loadForm(formId);
    userFormTitle = uForm2?.title ?? userFormTitle;
  } catch (err) {
    console.log('loadForm (2nd) failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let userReadIds: string[] = [];
  try {
    const uSubs = await userClient.loadSubmissions(formId, { params: { limit: 10 } });
    userReadIds = Array.isArray(uSubs) ? uSubs.map((s: { _id?: string }) => s._id).filter(Boolean) : [];
  } catch (err) {
    console.log('loadSubmissions failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  console.log('Form:', userFormTitle ?? formId);
  console.log('Submissions created (ids):', userCreatedIds.join(', ') || '—');
  console.log('Submissions read (ids):', userReadIds.join(', ') || '—');
  console.log('');

  console.log('--- Actions (user, same form) ---');
  console.log('Same operations: availableActions, actionInfo(save), loadActions, submissionExists, exportSubmissions.');
  console.log('');

  let uActionsSummary = '—';
  try {
    const uAvailable = await userClient.availableActions(formId);
    const uNames = uAvailable.map((a: { name?: string }) => a.name).filter(Boolean);
    uActionsSummary = uNames.length ? uNames.join(', ') : '—';
  } catch (err) {
    console.log('availableActions failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let uActionInfoTitle = '—';
  try {
    const uInfo = await userClient.actionInfo(formId, 'save');
    uActionInfoTitle = uInfo?.title ?? uInfo?.name ?? '—';
  } catch (err) {
    console.log('actionInfo failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let uActionsCount = 0;
  try {
    const uActions = await userClient.loadActions(formId);
    uActionsCount = Array.isArray(uActions) ? uActions.length : 0;
  } catch (err) {
    console.log('loadActions failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let uExists: string | null = null;
  try {
    const uExistsResult = await userClient.submissionExists(formId, { params: { 'data.field1': 'User second' } });
    uExists = uExistsResult ? uExistsResult._id : null;
  } catch (err) {
    console.log('submissionExists failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }
  let uExportCount: number | null = null;
  try {
    const uExported = await userClient.exportSubmissions(formId, { format: 'json' });
    if (Array.isArray(uExported)) uExportCount = uExported.length;
    else if (uExported && typeof uExported === 'object' && Array.isArray((uExported as { data?: unknown[] }).data)) {
      uExportCount = (uExported as { data: unknown[] }).data.length;
    }
  } catch (err) {
    console.log('exportSubmissions failed:', (err instanceof Error ? err.message : String(err)).slice(0, 80));
  }

  console.log('availableActions:', uActionsSummary);
  console.log('actionInfo(save):', uActionInfoTitle);
  console.log('loadActions:', uActionsCount, 'action(s)');
  console.log('submissionExists(by data.field1):', uExists ? `found ${uExists}` : 'not found');
  console.log('exportSubmissions:', uExportCount != null ? `${uExportCount} row(s)` : '—');
  console.log('');
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
