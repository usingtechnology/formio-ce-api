# Form.io CE API Exploration

This repository exists to explore the HTTP API exposed by a vanilla Form.io Community Edition server, document the parts that are useful in practice, and wrap those endpoints in a small TypeScript client that can be reused from scripts and from a React/Next.js application.

The devcontainer is the primary development environment for this repository. The checked-in Docker, Compose, environment, and port configuration are designed around opening the project in the devcontainer first and running everything from there.

The project goes one step further than simple API exploration:

- It includes repeatable scripts that exercise the server and show what the CE API actually supports.
- It includes a `FormioCommunityEditionAPIv5Client` class for talking to Form.io CE from TypeScript.
- It includes an Express proxy plus a Next.js app so `@formio/react` components can run against a same-origin API layer instead of calling the Form.io server directly from the browser.

## Quick Start

This repo is meant to be run from the devcontainer.

1. Open the project in the devcontainer.
2. Create your local environment file:

```bash
cp .env.example .env
```

3. Start Form.io CE and MongoDB:

```bash
./.devcontainer/up-formio.sh
```

4. Install dependencies:

```bash
npm install
```

5. Optionally run the exploration scripts first:

```bash
npm run v5-client
npm run tagged-forms-client
npm run create-user
```

6. Start the app:

```bash
npm run dev
```

Then open `http://localhost:3333` and sign in with `formio@localhost.com` / `formio`, or with a user you created via `npm run create-user`.

## What This Repository Demonstrates

- How to authenticate against Form.io CE and capture the `x-jwt-token`.
- How to create, list, load, update, and delete forms.
- How to create, list, load, update, and delete submissions.
- How roles, access info, actions, existence checks, and exports behave in CE.
- How to use the same API surface from standalone scripts and from a browser application.
- Which extra proxy routes are useful when integrating Form.io React components into a Next.js app.

## Architecture

There are three layers in this repo:

1. `server/formio-v5-client.ts`
   A small TypeScript client for Form.io CE.
2. `scripts/*.ts`
   Runnable examples that use the client directly against a live CE server.
3. `server/*.ts` + `src/*`
   An Express server that mounts proxy/API routes and then hands off to Next.js for the UI.

All runtime behavior targets a deployed Form.io CE server via HTTP. In local development, the included devcontainer tooling can also start a CE deployment plus MongoDB for you.

## Devcontainer Notes

This repository is configured around the devcontainer workflow.

- The devcontainer lives in `.devcontainer/`.
- The application listens on `3333`.
- Form.io CE listens on `3331`.
- `FORMIO_BASE_URL` is set for the devcontainer environment.
- `.devcontainer/docker-compose.yml` is architecture-neutral and starts MongoDB plus Form.io CE.
- `.devcontainer/docker-compose.apple-silicon.override.yml` adds the `linux/amd64` platform pin only when needed.
- `.devcontainer/up-formio.sh` automatically uses the Apple Silicon override on Apple Silicon or ARM64 Docker engines.

The checked-in configuration is intended for devcontainer-based development. The app, scripts, and proxy all expect to talk to the CE server configured there unless you override the environment variables.

## Environment

The repository expects these environment variables:

- `FORMIO_BASE_URL`: base URL of the Form.io CE server. Default: `http://localhost:3331`
- `PORT`: local app port. Default: `3333`
- `FORMIO_ADMIN_USERNAME`: admin username used by the server-side auth check/client bootstrap
- `FORMIO_ADMIN_PASSWORD`: admin password used by the server-side auth check/client bootstrap
- `FORMIO_LOG_URLS`: set to `0` to disable request logging to the CE server

Use `.env.example` as the reference for the expected local values. It is intended to be copied directly to `.env`. The local `.env` file is ignored by git.

```bash
cp .env.example .env
```

## Running Locally

1. Open the project in the devcontainer.
2. Start Form.io CE and MongoDB:

```bash
./.devcontainer/up-formio.sh
```

3. Install dependencies:

```bash
npm install
```

4. Optionally run the scripts first to validate the CE server and explore the API surface:

```bash
npm run v5-client
npm run tagged-forms-client
npm run create-user
```

5. Start the app:

```bash
npm run dev
```

Then open `http://localhost:3333` and log in with `formio@localhost.com` / `formio`, or with a user created by `npm run create-user`.

## Repository Layout

- `server/formio-v5-client.ts`: TypeScript API client for Form.io CE
- `server/formio-v5-routes.ts`: Express proxy routes mapped to a subset of the client
- `server/api-routes.ts`: app-specific API routes for login/config/auth checks
- `server/index.ts`: Express + Next.js entrypoint
- `scripts/`: direct API exploration scripts
- `src/app/`: Next.js routes
- `src/next/`: client-side Form.io integration helpers and pages
- `src/components/formio-components.tsx`: Bootstrap-styled wrappers for `@formio/react`

## Scripts

### `npm run v5-client`

Runs `scripts/run-v5-client.ts`.

This is the main end-to-end API exploration script. It illustrates:

- logging in as the deploy admin
- creating a second admin and a regular user
- logging in as both new identities
- creating a form
- creating and loading submissions
- loading roles
- checking actions-related endpoints
- checking submission existence by query
- exporting submissions
- comparing what an admin can do versus what an authenticated user can do on the same form

It is the best script for understanding the breadth of the current API client.

### `npm run tagged-forms-client`

Runs `scripts/run-tagged-forms-client.ts`.

This script illustrates how tagging behaves for forms and how that can be used in practice:

- create multiple forms with a shared run tag and unique per-form tags
- create submissions for each tagged form
- load all forms and filter client-side by tag
- query forms server-side with `forms?tags=...`
- load submissions for tagged forms and correlate them back to form tags

If `CLEANUP_TAGGED_FORMS=1` is set, it also deletes the forms created by the script at the end.

### `npm run create-user`

Runs `scripts/create-users.ts`.

This is a small interactive helper script. It illustrates:

- logging in as the deploy admin
- creating either an `admin` or `user` resource submission
- verifying that the newly created account can log in successfully

It is useful when you want a quick manual sanity check for provisioning and login flows.

## API Client

The main API client is `FormioCommunityEditionAPIv5Client` in `server/formio-v5-client.ts`.

### Auth and Session

- `login()`: logs in through `/admin/login` or `/user/login` and stores the returned JWT
- `getToken()`: returns the currently stored JWT
- `loginWithCredentials(baseUrl, email, password)`: one-off login helper that returns a JWT without requiring you to manage a client instance

### Forms

- `loadForms(query?, opts?)`: list forms
- `loadForm(formId, query?, opts?)`: load one form
- `saveForm(data, opts?)`: create or update a form depending on whether `_id` exists
- `deleteForm(formId, opts?)`: delete a form

### Submissions

- `loadSubmissions(formId, query?, opts?)`: list submissions for a form
- `loadSubmission(formId, submissionId, query?, opts?)`: load one submission
- `saveSubmission(formId, data, opts?)`: create or update a submission depending on whether `_id` exists
- `deleteSubmission(formId, submissionId, opts?)`: delete a submission

### Project and Access Metadata

- `loadRoles(query?, opts?)`: list roles
- `loadProject(opts?)`: load project-level information from the CE root endpoint
- `currentUser(opts?)`: load the currently authenticated user
- `loadAccessInfo(opts?)`: load access information
- `logout(opts?)`: call the CE logout endpoint

### User Provisioning

- `createAdmin({ email, password })`: create an admin resource submission
- `createUser({ email, password })`: create a user resource submission

### Extra CE Exploration Helpers

- `availableActions(formId, opts?)`: load available actions for a form
- `actionInfo(formId, name, opts?)`: load a named action definition
- `loadActions(formId, query?, opts?)`: load actions through the `/action` endpoint
- `submissionExists(formId, query?, opts?)`: query the `/exists` endpoint
- `exportSubmissions(formId, options?, opts?)`: export submissions, currently defaulting to JSON

### Supporting Exports

- `getBaseUrl()`: resolves the CE base URL from environment
- `getAuthenticatedFormioClient()`: returns a lazily initialized server-side client using `FORMIO_ADMIN_USERNAME` and `FORMIO_ADMIN_PASSWORD`
- `verifyFormioAuth()`: checks whether the configured server-side admin credentials can log in successfully
- `FormioApiError`: error wrapper that captures HTTP status, response body, and URL

### Intentionally Left Out

Not every Form.io API concept is represented in this client.

- Revisions are intentionally left out. During this CE exploration we did not find a useful vanilla CE revisions flow to rely on, so revision read/fetch APIs were not added to the client.
- Teams-related APIs are not included. They were not part of the supported CE workflow this repository focuses on.
- Project support is intentionally narrow. The client includes project-root and access metadata helpers such as `loadProject()` and `loadAccessInfo()`, but it does not try to model a larger project administration API surface.

In other words, this client focuses on the parts of vanilla Form.io CE that were directly useful and verifiable in this repository: authentication, forms, submissions, roles, access checks, and a few related helper endpoints.

## Proxy Routes

The app exposes two related HTTP layers:

### 1. App API routes

Defined in `server/api-routes.ts`.

- `POST /api/login`
  Accepts email/password, logs in against Form.io CE, and returns a JWT for the browser app.
- `GET /api/config`
  Returns the browser-facing base URL that the React app should use for Form.io requests.
- `GET /api/formio-auth-check`
  Verifies that the configured server-side admin credentials can authenticate.

These routes are app-specific conveniences. They do not exist on the vanilla CE server.

### 2. Form.io proxy routes

Mounted at `/formio` by `server/formio-proxy-routes.ts` and implemented in `server/formio-v5-routes.ts`.

The proxy currently adds:

- same-origin access from the Next.js app to Form.io CE
- forwarding of `x-jwt-token` from browser requests to the CE server
- normalized query parameter handling
- normalized JSON error responses
- a stable base URL for `FormioProvider` in the browser

The proxy currently exposes these CE-backed routes:

- `GET /formio/`
- `GET /formio/current`
- `GET /formio/access`
- `GET /formio/role`
- `GET /formio/logout`
- `POST /formio/logout`
- `GET /formio/form`
- `POST /formio/form`
- `GET /formio/form/:id`
- `PUT /formio/form/:id`
- `DELETE /formio/form/:id`
- `GET /formio/form/:formId/submission`
- `POST /formio/form/:formId/submission`
- `GET /formio/form/:formId/submission/:sid`
- `PUT /formio/form/:formId/submission/:sid`
- `DELETE /formio/form/:formId/submission/:sid`

Important: the proxy intentionally exposes only the subset needed by the current browser app. The API client itself is broader than the proxy. Endpoints such as actions, export, and submission existence checks are explored by the scripts/client but are not yet mounted through `/formio`.

## React / Next.js Demo

The Next.js app shows that the API layer is usable from a browser application built on `@formio/react`.

### Form.io React components used

- `FormioProvider`
- `FormGrid`
- `FormEdit`
- `Form`
- `useFormioContext`

The app also provides custom Bootstrap-styled subcomponents for `FormGrid`, `SubmissionTable`, and `FormEdit` via `src/components/formio-components.tsx`, because the library components are intentionally unstyled by default.

### What the UI demonstrates

- login and JWT persistence in the browser
- loading the Form.io base URL from `/api/config`
- browsing forms
- creating forms
- editing forms
- rendering forms for submission
- listing submissions
- viewing an individual submission in read-only mode

The key integration detail is that the browser is pointed at the local `/formio` proxy, not directly at the CE server. That keeps auth and routing under the app's control while remaining compatible with the Form.io React components.

## Why The Proxy Helps

The proxy is what makes the React app practical:

- it gives the browser a same-origin Form.io base URL
- it lets the app pass JWTs through a controlled layer
- it hides the direct CE host from the browser-facing integration
- it allows the app to add its own login/config/auth routes alongside the Form.io-compatible routes
- it lets the UI use Form.io React components without having to reimplement the Form.io HTTP contract in the browser

## Notes

- This repository is focused on vanilla Form.io Community Edition behavior, not enterprise-only APIs.
- The scripts and the browser app both assume a live CE server is reachable.
- The current browser proxy covers the routes needed for forms and submissions; it can be expanded later if more CE endpoints need to be exercised from the UI.
