/**
 * Formio CE v5 client — forms + submissions only. Used by formio-v5-routes (proxy).
 */

export function getBaseUrl(): string {
  return process.env.FORMIO_BASE_URL || "http://localhost:3331";
}

export class FormioApiError extends Error {
  readonly status: number;
  readonly body: string;
  readonly url: string;

  constructor(status: number, body: string, url: string) {
    super(`Formio API ${status}: ${body}`);
    this.name = "FormioApiError";
    this.status = status;
    this.body = body;
    this.url = url;
  }
}

const FORMIO_LOG_URLS = process.env.FORMIO_LOG_URLS !== "0";

function logFormioUrl(method: string, url: string, source: string): void {
  if (FORMIO_LOG_URLS) console.log(`[Formio ${source}] ${method} ${url}`);
}

export type FormioQuery = { params?: Record<string, string | number | boolean> } | undefined;

function buildQueryString(query?: FormioQuery): string {
  if (!query?.params || typeof query.params !== "object") return "";
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(query.params)) {
    if (v !== undefined && v !== null) search.set(k, String(v));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormioForm = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormioSubmission = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormioAction = any;

export type FormioRequestOptions = { token?: string };

export interface FormioCommunityEditionAPIv5Options {
  baseUrl: string;
  username: string;
  password: string;
  actor?: string;
}

export class FormioCommunityEditionAPIv5Client {
  private readonly _baseUrl: string;
  private readonly username: string;
  private readonly password: string;
  private readonly actor: string | undefined;
  private token: string | null = null;

  constructor(options: FormioCommunityEditionAPIv5Options) {
    this._baseUrl = options.baseUrl.replace(/\/$/, "");
    this.username = options.username;
    this.password = options.password;
    this.actor = options.actor;
  }

  async login(): Promise<void> {
    const body = JSON.stringify({ data: { email: this.username, password: this.password } });
    const loginPaths = ["/admin/login", "/user/login"];
    let lastError: Error | null = null;
    for (const path of loginPaths) {
      const url = `${this._baseUrl}${path}`;
      if (FORMIO_LOG_URLS) logFormioUrl("POST", url, this.actor ? `Login (${this.actor})` : "Login");
      let res: Response;
      try {
        res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
      } catch (err) {
        lastError = new Error(`Formio login request failed: ${err instanceof Error ? err.message : err}`);
        continue;
      }
      const text = await res.text();
      if (!res.ok) {
        lastError = new Error(`Formio login failed ${res.status}: ${text}`);
        continue;
      }
      const jwt = res.headers.get("x-jwt-token");
      if (!jwt) {
        lastError = new Error("Formio login response missing x-jwt-token header");
        continue;
      }
      this.token = jwt;
      if (FORMIO_LOG_URLS) console.log("[Formio login] Success" + (this.actor ? ` (${this.actor})` : "") + " via", path);
      return;
    }
    throw lastError ?? new Error("Formio login failed");
  }

  getToken(): string | null {
    return this.token;
  }

  /**
   * One-off login with given credentials. Does not store the client globally.
   * Returns the JWT from Formio CE (x-jwt-token) or throws.
   */
  static async loginWithCredentials(
    baseUrl: string,
    email: string,
    password: string
  ): Promise<string> {
    const client = new FormioCommunityEditionAPIv5Client({
      baseUrl: baseUrl.replace(/\/$/, ""),
      username: email,
      password,
    });
    await client.login();
    const token = client.getToken();
    if (!token) throw new Error("Formio login did not return a token");
    return token;
  }

  private async request<T>(
    path: string,
    method: string,
    body?: unknown,
    opts?: FormioRequestOptions
  ): Promise<T> {
    const url = `${this._baseUrl}${path}`;
    if (FORMIO_LOG_URLS) logFormioUrl(method, url, this.actor ?? "API");
    const token = opts?.token ?? this.token ?? undefined;
    const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
    if (token) headers["x-jwt-token"] = token;
    const res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    if (!res.ok) throw new FormioApiError(res.status, text, url);
    if (res.status === 204 || !text) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return undefined as T;
    }
  }

  async loadForms(query?: FormioQuery, opts?: FormioRequestOptions): Promise<FormioForm[]> {
    const qs = buildQueryString(query);
    const result = await this.request<FormioForm[] | { serverCount: number }>(`/form${qs}`, "GET", undefined, opts);
    return Array.isArray(result) ? result : [];
  }

  async loadForm(formId: string, query?: FormioQuery, opts?: FormioRequestOptions): Promise<FormioForm> {
    const qs = buildQueryString(query);
    return this.request<FormioForm>(`/form/${formId}${qs}`, "GET", undefined, opts);
  }

  async saveForm(data: FormioForm, opts?: FormioRequestOptions): Promise<FormioForm> {
    if (data._id) return this.request<FormioForm>(`/form/${data._id}`, "PUT", data, opts);
    return this.request<FormioForm>("/form", "POST", data, opts);
  }

  async deleteForm(formId: string, opts?: FormioRequestOptions): Promise<void> {
    await this.request<void>(`/form/${formId}`, "DELETE", undefined, opts);
  }

  async loadSubmissions(
    formId: string,
    query?: FormioQuery,
    opts?: FormioRequestOptions
  ): Promise<FormioSubmission[]> {
    const qs = buildQueryString(query);
    const result = await this.request<FormioSubmission[] | { serverCount: number }>(
      `/form/${formId}/submission${qs}`,
      "GET",
      undefined,
      opts
    );
    return Array.isArray(result) ? result : [];
  }

  async loadSubmission(
    formId: string,
    submissionId: string,
    query?: FormioQuery,
    opts?: FormioRequestOptions
  ): Promise<FormioSubmission> {
    const qs = buildQueryString(query);
    return this.request<FormioSubmission>(`/form/${formId}/submission/${submissionId}${qs}`, "GET", undefined, opts);
  }

  async saveSubmission(
    formId: string,
    data: FormioSubmission,
    opts?: FormioRequestOptions
  ): Promise<FormioSubmission> {
    if (data._id) {
      return this.request<FormioSubmission>(`/form/${formId}/submission/${data._id}`, "PUT", data, opts);
    }
    return this.request<FormioSubmission>(`/form/${formId}/submission`, "POST", data, opts);
  }

  async deleteSubmission(
    formId: string,
    submissionId: string,
    opts?: FormioRequestOptions
  ): Promise<void> {
    await this.request<void>(`/form/${formId}/submission/${submissionId}`, "DELETE", undefined, opts);
  }

  // ---------- Roles, resource submissions, actions, exists, export ----------

  async loadRoles(
    query?: FormioQuery,
    opts?: FormioRequestOptions
  ): Promise<{ _id: string; title?: string; name?: string }[]> {
    const qs = buildQueryString(query);
    const result = await this.request<{ _id: string; title?: string; name?: string }[]>(`/role${qs}`, "GET", undefined, opts);
    return Array.isArray(result) ? result : [];
  }

  async loadProject(opts?: FormioRequestOptions): Promise<Record<string, unknown>> {
    const project = await this.request<unknown>("", "GET", undefined, opts);
    if (project && typeof project === "object" && !Array.isArray(project)) {
      return project as Record<string, unknown>;
    }

    const accessInfo = await this.loadAccessInfo(opts).catch(() => ({}));
    return {
      access: [],
      ...(accessInfo && typeof accessInfo === "object" && !Array.isArray(accessInfo) ? accessInfo : {}),
    };
  }

  async currentUser(opts?: FormioRequestOptions): Promise<Record<string, unknown> | null> {
    return this.request<Record<string, unknown> | null>("/current", "GET", undefined, opts);
  }

  async loadAccessInfo(opts?: FormioRequestOptions): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>("/access", "GET", undefined, opts);
  }

  async logout(opts?: FormioRequestOptions): Promise<Record<string, unknown> | undefined> {
    return this.request<Record<string, unknown> | undefined>("/logout", "GET", undefined, opts);
  }

  async createAdmin(data: { email: string; password: string }): Promise<{ ok: boolean; status: number; body: string }> {
    return this.createResourceSubmission("admin", data);
  }

  async createUser(data: { email: string; password: string }): Promise<{ ok: boolean; status: number; body: string }> {
    return this.createResourceSubmission("user", data);
  }

  private async createResourceSubmission(
    resource: "user" | "admin",
    data: { email: string; password: string }
  ): Promise<{ ok: boolean; status: number; body: string }> {
    const url = `${this._baseUrl}/${resource}/submission`;
    const body = JSON.stringify({ data });
    const token = this.getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["x-jwt-token"] = token;
    const res = await fetch(url, { method: "POST", headers, body });
    const text = await res.text();
    return { ok: res.ok, status: res.status, body: text };
  }

  async availableActions(formId: string, opts?: FormioRequestOptions): Promise<FormioAction[]> {
    const result = await this.request<FormioAction[]>(`/form/${formId}/actions`, "GET", undefined, opts);
    return Array.isArray(result) ? result : [];
  }

  async actionInfo(formId: string, name: string, opts?: FormioRequestOptions): Promise<FormioAction> {
    return this.request<FormioAction>(`/form/${formId}/actions/${encodeURIComponent(name)}`, "GET", undefined, opts);
  }

  async loadActions(
    formId: string,
    query?: FormioQuery,
    opts?: FormioRequestOptions
  ): Promise<FormioAction[]> {
    const qs = buildQueryString(query);
    const result = await this.request<FormioAction[]>(`/form/${formId}/action${qs}`, "GET", undefined, opts);
    return Array.isArray(result) ? result : [];
  }

  async submissionExists(
    formId: string,
    query?: FormioQuery,
    opts?: FormioRequestOptions
  ): Promise<{ _id: string } | null> {
    const qs = buildQueryString(query);
    try {
      return await this.request<{ _id: string }>(`/form/${formId}/exists${qs}`, "GET", undefined, opts);
    } catch {
      return null;
    }
  }

  async exportSubmissions(
    formId: string,
    options?: { format?: string },
    opts?: FormioRequestOptions
  ): Promise<unknown> {
    const format = options?.format ?? "json";
    const qs = buildQueryString({ params: { format } });
    const url = `${this._baseUrl}/form/${formId}/export${qs}`;
    const token = opts?.token ?? this.getToken() ?? undefined;
    const headers: Record<string, string> = { Accept: format === "json" ? "application/json" : "text/plain" };
    if (token) headers["x-jwt-token"] = token;
    const res = await fetch(url, { method: "GET", headers });
    const text = await res.text();
    if (!res.ok) throw new Error(`Formio API ${res.status}: ${text}`);
    if (format === "json") return text ? JSON.parse(text) : null;
    return text;
  }
}

let authenticatedClient: FormioCommunityEditionAPIv5Client | null = null;
let authenticatedClientInit: Promise<FormioCommunityEditionAPIv5Client> | null = null;

export async function getAuthenticatedFormioClient(): Promise<FormioCommunityEditionAPIv5Client | null> {
  const username = process.env.FORMIO_ADMIN_USERNAME;
  const password = process.env.FORMIO_ADMIN_PASSWORD;
  if (!username || !password) return null;
  if (authenticatedClient) return authenticatedClient;
  if (!authenticatedClientInit) {
    authenticatedClientInit = (async () => {
      const client = new FormioCommunityEditionAPIv5Client({
        baseUrl: getBaseUrl(),
        username,
        password,
      });
      await client.login();
      authenticatedClient = client;
      return client;
    })();
  }
  try {
    return await authenticatedClientInit;
  } catch {
    authenticatedClientInit = null;
    return null;
  }
}

export async function verifyFormioAuth(): Promise<{
  ok: boolean;
  hasToken?: boolean;
  error?: string;
  baseUrl?: string;
  username?: string;
}> {
  const username = process.env.FORMIO_ADMIN_USERNAME;
  const password = process.env.FORMIO_ADMIN_PASSWORD;
  const baseUrl = getBaseUrl();
  if (!username || !password) {
    return { ok: false, error: "FORMIO_ADMIN_USERNAME or FORMIO_ADMIN_PASSWORD not set", baseUrl };
  }
  try {
    const client = new FormioCommunityEditionAPIv5Client({ baseUrl, username, password });
    await client.login();
    return { ok: true, hasToken: !!client.getToken(), baseUrl, username: `${username.slice(0, 3)}***` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), baseUrl };
  }
}
