# React components → API calls and server-side clients

This describes which React components trigger which HTTP/API calls and how the server uses the v5 client vs the formio-api client.

## Full proxy and baseUrl

We have a **v5-only proxy** and the **baseUrl points to it**.

- **Proxy:** `server/formio-v5-routes.ts` defines the proxy routes (form + submission CRUD). Mounted at `/formio` in `api-routes.ts`. Uses **only** `server/formio-v5-client.ts` (no formio-api).
- **baseUrl:** `GET /api/config` returns `formioBaseUrl: http://localhost:<port>/formio`. FormGrid, SubmissionTable, and any Formio SDK requests hit our v5 routes. Token comes from `getAuthenticatedFormioClient()`.
- **REST `/api/forms*`:** Also v5 client only; FormNewPage and FormEditPage use these.

## Summary

| Component | What it does | HTTP / path | Server-side | Client used |
|-----------|--------------|-------------|-------------|-------------|
| **App** | Load config for FormioProvider | `GET /api/config` | Returns `formioBaseUrl` (proxy URL) | None |
| **FormListPage** | List forms (grid) | Requests to **FormioProvider baseUrl** (e.g. `GET /formio/form?type=form`) | **Proxy** `FORMIO_PROXY_PATH/*` → Formio CE | **v5**: token only (injected in proxy) |
| **FormNewPage** | Create form (builder) | `POST /api/forms` | `fallbackClient.saveForm(body, { token })` | **formio-api** `FormioClient.saveForm`; token from v5 or `x-jwt-token` |
| **FormEditPage** | Load form, edit form | `GET /api/forms/:id`<br>`PUT /api/forms/:id` | `fallbackClient.loadForm(id)`<br>`fallbackClient.updateForm(id, body)` | **formio-api** `loadForm`, `updateForm`; token from v5 or header |
| **FormSubmissionsPage** | List submissions for a form | Requests to **FormioProvider baseUrl** (e.g. `GET /formio/form/:formId/submission`) | **Proxy** → Formio CE | **v5**: token only (injected in proxy) |

So:

- **FormGrid** and **SubmissionTable** (`@formio/react`) use **FormioProvider baseUrl** → all their requests go to the **proxy** (`/formio/*`), which forwards to Formio CE and injects the **v5 client token**. No use of our REST `/api/forms` or `/api/forms/:id/submissions`.
- **FormNewPage** and **FormEditPage** use our **REST API** (`/api/forms`, `/api/forms/:id`). Those routes use **formio-api**’s `FormioClient` (loadForms, saveForm, loadForm, updateForm, deleteForm, loadSubmissions, saveSubmission, loadSubmission, deleteSubmission) with a token that comes from **getAuthenticatedFormioClient()** (v5) or from the request header `x-jwt-token`.

## Token flow

- **v5 client** is used to obtain an auth token (admin login when `FORMIO_ADMIN_*` is set) via `getAuthenticatedFormioClient()`.
- That token is:
  1. Injected into every **proxy** request to Formio CE (`/formio/*`).
  2. Passed into **withClient** for `/api/*` routes and used when calling `fallbackClient.*(..., { token })`.
- So the v5 client is not used for form/submission **methods** from the React app; it is used only to supply the token. The actual form/submission API methods used by the REST API are on **formio-api**’s `FormioClient` (`getFormioClient()`).

## API routes that use the token (formio-api methods)

All under `server/api-routes.ts` with `withClient(req, fn)` (token from v5 or `x-jwt-token`):

| Route | Method | formio-api / v5 |
|-------|--------|------------------|
| `/api/forms` | GET | `fallbackClient.loadForms(undefined, { token })` |
| `/api/forms` | POST | `fallbackClient.saveForm(body, { token })` |
| `/api/forms/:id` | GET | `fallbackClient.loadForm(id, { token })` |
| `/api/forms/:id` | PUT | `fallbackClient.updateForm(id, body, { token })` |
| `/api/forms/:id` | DELETE | `fallbackClient.deleteForm(id, { token })` |
| `/api/forms/:formId/submissions` | GET | `fallbackClient.loadSubmissions(formId, undefined, { token })` |
| `/api/forms/:formId/submissions` | POST | `fallbackClient.saveSubmission(formId, body, { token })` |
| `/api/forms/:formId/submissions/:sid` | GET | `fallbackClient.loadSubmission(formId, sid, { token })` |
| `/api/forms/:formId/submissions/:sid` | PUT | `fallbackClient.saveSubmission(formId, body, { token })` |
| `/api/forms/:formId/submissions/:sid` | DELETE | `fallbackClient.deleteSubmission(formId, sid, { token })` |

`fallbackClient` is **getFormioClient()** from `formio-api.ts` (FormioClient). The v5 client is used only to provide the token (and for `/api/formio-auth-check` / proxy).

## React components and their calls (detail)

- **App.tsx**  
  - `fetch('/api/config')` → no Formio client; returns `formioBaseUrl` (proxy URL) for `FormioProvider`.

- **FormListPage.tsx**  
  - Renders `<FormGrid formQuery={{ type: 'form' }} />`.  
  - FormGrid uses FormioProvider’s `baseUrl` and issues requests to the Formio API (e.g. list forms). Those go to our proxy (`/formio/...`), which uses the v5 client only for the token.

- **FormNewPage.tsx**  
  - `saveFormFn`: `POST /api/forms` with form JSON.  
  - Server: `fallbackClient.saveForm(req.body, { token })` (formio-api).

- **FormEditPage.tsx**  
  - On load: `fetch(\`/api/forms/${id}\`)` → `fallbackClient.loadForm(id, { token })`.  
  - On save: `fetch(\`/api/forms/${id}\`, { method: 'PUT', body })` → `fallbackClient.updateForm(id, body, { token })`.

- **FormSubmissionsPage.tsx**  
  - Renders `<SubmissionTable formId={formId} limit={10} />`.  
  - SubmissionTable uses FormioProvider’s `baseUrl` and issues requests to the Formio API (e.g. list submissions). Those go to our proxy; v5 client supplies the token only.

So: **which React components use which API calls** — and **which use v5 client vs formio-api** — is as in the table and sections above.
