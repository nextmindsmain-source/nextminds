// Google sign-in for the SEO page: the browser-only OAuth redirect flow (no client secret,
// read-only scopes). The short-lived access token stays in this tab's sessionStorage.
const TOKEN = "nma-google-token";
const STATE = "nma-google-state";
const SCOPES = "https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly";

export const redirectUri = () => `${window.location.origin}/admin/seo`;

export function googleToken(): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TOKEN) ?? "null") as { token: string; expires: number } | null;
    return saved && saved.expires > Date.now() ? saved.token : null;
  } catch {
    return null;
  }
}

export function connectGoogle(clientId: string) {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE, state);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "token",
    scope: SCOPES,
    include_granted_scopes: "true",
    state,
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

export function disconnectGoogle() {
  sessionStorage.removeItem(TOKEN);
}

/** Reads the token Google puts in the URL fragment after sign-in, then removes it from the address bar. */
export function takeGoogleRedirect(): string | null {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const token = hash.get("access_token");
  const error = hash.get("error");
  if (!token && !error) return null;
  const expected = sessionStorage.getItem(STATE);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  sessionStorage.removeItem(STATE);
  if (error) return `Google sign-in was not completed (${error}).`;
  if (!expected || hash.get("state") !== expected) return "Google sign-in could not be verified. Please try again.";
  sessionStorage.setItem(TOKEN, JSON.stringify({ token, expires: Date.now() + Number(hash.get("expires_in") ?? 3600) * 1000 - 30000 }));
  return null;
}

async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${googleToken() ?? ""}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  if (res.status === 401) disconnectGoogle();
  if (!res.ok) throw new Error(json.error?.message ?? `Google returned ${res.status}`);
  return json as T;
}

export type Totals = { clicks: number; impressions: number; ctr: number; position: number };
export type SearchSite = { url: string; current: Totals; previous: Totals; queries: (Totals & { query: string })[]; error?: string };
export type Property = { id: string; name: string; account: string; users: number; sessions: number; views: number; previousUsers: number; error?: string };

const ZERO: Totals = { clicks: 0, impressions: 0, ctr: 0, position: 0 };
const isoDay = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);

type Rows = { rows?: (Totals & { keys?: string[] })[] };

export async function searchConsole(): Promise<SearchSite[]> {
  const list = await api<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>("https://www.googleapis.com/webmasters/v3/sites");
  const sites = (list.siteEntry ?? []).filter((s) => s.permissionLevel !== "siteUnverifiedUser");
  return Promise.all(
    sites.map(async ({ siteUrl }) => {
      const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
      try {
        // Search Console data lags by about two days.
        const [current, previous, queries] = await Promise.all([
          api<Rows>(url, { startDate: isoDay(29), endDate: isoDay(2) }),
          api<Rows>(url, { startDate: isoDay(57), endDate: isoDay(30) }),
          api<Rows>(url, { startDate: isoDay(29), endDate: isoDay(2), dimensions: ["query"], rowLimit: 8 }),
        ]);
        return {
          url: siteUrl,
          current: current.rows?.[0] ?? ZERO,
          previous: previous.rows?.[0] ?? ZERO,
          queries: (queries.rows ?? []).map((r) => ({ ...r, query: r.keys?.[0] ?? "" })),
        };
      } catch (e) {
        return { url: siteUrl, current: ZERO, previous: ZERO, queries: [], error: e instanceof Error ? e.message : "Could not load" };
      }
    }),
  );
}

type Accounts = { accountSummaries?: { displayName: string; propertySummaries?: { property: string; displayName: string }[] }[]; nextPageToken?: string };
type Report = { rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[] };

export async function analyticsProperties(): Promise<Property[]> {
  const found: { id: string; name: string; account: string }[] = [];
  let page = "";
  do {
    const data = await api<Accounts>(`https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200${page ? `&pageToken=${page}` : ""}`);
    for (const a of data.accountSummaries ?? [])
      for (const p of a.propertySummaries ?? []) found.push({ id: p.property, name: p.displayName, account: a.displayName });
    page = data.nextPageToken ?? "";
  } while (page);

  return Promise.all(
    found.map(async (p) => {
      try {
        const report = await api<Report>(`https://analyticsdata.googleapis.com/v1beta/${p.id}:runReport`, {
          dateRanges: [
            { startDate: "28daysAgo", endDate: "yesterday" },
            { startDate: "56daysAgo", endDate: "29daysAgo" },
          ],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }],
        });
        // With two date ranges Google labels each row with a dateRange dimension.
        const row = (name: string) => report.rows?.find((r) => r.dimensionValues?.[0]?.value === name)?.metricValues;
        const now = row("date_range_0");
        return {
          ...p,
          users: Number(now?.[0]?.value ?? 0),
          sessions: Number(now?.[1]?.value ?? 0),
          views: Number(now?.[2]?.value ?? 0),
          previousUsers: Number(row("date_range_1")?.[0]?.value ?? 0),
        };
      } catch (e) {
        return { ...p, users: 0, sessions: 0, views: 0, previousUsers: 0, error: e instanceof Error ? e.message : "Could not load" };
      }
    }),
  );
}
