// SEO overview for every site in your Google Search Console and every Google Analytics 4 property.
import { ArrowsClockwise, GoogleLogo } from "@phosphor-icons/react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { useAdminData } from "./data";
import { analyticsProperties, connectGoogle, disconnectGoogle, googleToken, redirectUri, type Property, type SearchSite, searchConsole, takeGoogleRedirect } from "./google";
import { useStored } from "./prefs";
import { PageHead } from "./ui";

const sample = {
  sites: [
    { url: "sc-domain:example-one.com", current: { clicks: 1240, impressions: 38200, ctr: 0.0325, position: 14.2 }, previous: { clicks: 1105, impressions: 35100, ctr: 0.0315, position: 15.1 }, queries: [{ query: "web design niagara", clicks: 86, impressions: 1400, ctr: 0.061, position: 6.4 }, { query: "ai automation for small business", clicks: 41, impressions: 2200, ctr: 0.019, position: 11.8 }] },
    { url: "https://www.example-two.ca/", current: { clicks: 310, impressions: 9100, ctr: 0.034, position: 21.7 }, previous: { clicks: 362, impressions: 9800, ctr: 0.037, position: 19.9 }, queries: [] },
  ] as SearchSite[],
  properties: [
    { id: "properties/1", name: "Example One", account: "NextMinds", users: 2140, sessions: 2890, views: 7012, previousUsers: 1980 },
    { id: "properties/2", name: "Example Two", account: "Client", users: 512, sessions: 640, views: 1320, previousUsers: 590 },
  ] as Property[],
};

const num = (n: number) => Math.round(n).toLocaleString("en-CA");
const siteName = (url: string) => url.replace("sc-domain:", "").replace(/^https?:\/\//, "").replace(/\/$/, "");

function Change({ now, before, lowerIsBetter = false }: { now: number; before: number; lowerIsBetter?: boolean }) {
  if (!before) return <small className="nma-muted">new</small>;
  const change = ((now - before) / before) * 100;
  const good = lowerIsBetter ? change <= 0 : change >= 0;
  return (
    <small className={good ? "nma-up" : "nma-down"}>
      {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
    </small>
  );
}

export function SeoPage() {
  const { demo } = useAdminData();
  const [clientId, setClientId] = useStored("nma-google-client-id", (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "");
  const [draft, setDraft] = useState("");
  const [connected, setConnected] = useState(false);
  const [sites, setSites] = useState<SearchSite[] | null>(demo ? sample.sites : null);
  const [properties, setProperties] = useState<Property[] | null>(demo ? sample.properties : null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setErrors([]);
    const problems: string[] = [];
    const [s, p] = await Promise.allSettled([searchConsole(), analyticsProperties()]);
    if (s.status === "fulfilled") setSites(s.value);
    else problems.push(`Search Console: ${(s.reason as Error).message}`);
    if (p.status === "fulfilled") setProperties(p.value);
    else problems.push(`Analytics: ${(p.reason as Error).message}`);
    setErrors(problems);
    setConnected(Boolean(googleToken()));
    setBusy(false);
  }, []);

  useEffect(() => {
    const problem = takeGoogleRedirect();
    if (problem) setErrors([problem]);
    if (googleToken()) {
      setConnected(true);
      void load();
    }
  }, [load]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const id = draft.trim();
    if (!id.endsWith(".apps.googleusercontent.com")) return setErrors(["That doesn't look like a Client ID. It ends with .apps.googleusercontent.com"]);
    setErrors([]);
    setClientId(id);
  };

  const disconnect = () => {
    disconnectGoogle();
    setConnected(false);
    setSites(demo ? sample.sites : null);
    setProperties(demo ? sample.properties : null);
  };

  const clicks = sites?.reduce((n, s) => n + s.current.clicks, 0) ?? 0;
  const impressions = sites?.reduce((n, s) => n + s.current.impressions, 0) ?? 0;
  const users = properties?.reduce((n, p) => n + p.users, 0) ?? 0;

  return (
    <>
      <PageHead
        actions={
          connected ? (
            <>
              <button className="nma-btn" disabled={busy} onClick={() => void load()} type="button">
                <ArrowsClockwise size={18} /> {busy ? "Loading…" : "Refresh"}
              </button>
              <button className="nma-btn nma-btn--ghost" onClick={disconnect} type="button">
                Disconnect
              </button>
            </>
          ) : clientId ? (
            <button className="nma-btn nma-btn--primary" onClick={() => connectGoogle(clientId)} type="button">
              <GoogleLogo size={18} weight="bold" /> Connect Google
            </button>
          ) : undefined
        }
        sub="Search Console and Analytics for all your projects, last 28 days."
        title="SEO"
      />

      {errors.map((e) => (
        <div className="nma-alert" key={e} role="alert">
          {e}
        </div>
      ))}

      {!connected && demo ? <p className="nma-filter">Showing made-up example projects. Connect Google to see your own.</p> : null}

      {!connected ? (
        <div className="nma-card nma-setup">
          <h2>{clientId ? "Ready to connect" : "Set up the Google connection (once)"}</h2>
          {clientId ? (
            <p>
              Click <b>Connect Google</b> and sign in with the account that has your sites. Access is read-only and lasts one hour.{" "}
              <button className="nma-link" onClick={() => setClientId("")} type="button">
                Change Client ID
              </button>
            </p>
          ) : (
            <>
              <ol>
                <li>
                  In{" "}
                  <a href="https://console.cloud.google.com/apis/library" rel="noreferrer" target="_blank">
                    Google Cloud Console
                  </a>
                  , enable <b>Google Search Console API</b>, <b>Google Analytics Admin API</b> and <b>Google Analytics Data API</b>.
                </li>
                <li>Under Credentials, create an OAuth client ID of type “Web application”.</li>
                <li>
                  Add <code>{typeof window === "undefined" ? "" : redirectUri()}</code> to its authorised redirect URIs.
                </li>
                <li>Paste the Client ID here. It isn&rsquo;t a secret; do not paste the client secret.</li>
              </ol>
              <form className="nma-logtime" onSubmit={save}>
                <input aria-label="Google OAuth Client ID" onChange={(e) => setDraft(e.target.value)} placeholder="1234-abc.apps.googleusercontent.com" value={draft} />
                <button className="nma-btn nma-btn--primary" type="submit">
                  Save
                </button>
              </form>
            </>
          )}
        </div>
      ) : null}

      {sites || properties ? (
        <>
          <div className="nma-kpis nma-kpis--four">
            {[
              ["Projects", `${num(sites?.length ?? 0)} / ${num(properties?.length ?? 0)}`, "Search sites / Analytics properties"],
              ["Clicks", num(clicks), "From Google Search"],
              ["Impressions", num(impressions), "Times shown in Search"],
              ["Active users", num(users), "Across all properties"],
            ].map(([title, value, note]) => (
              <section className="nma-kpi" key={title}>
                <header>
                  <small>{title}</small>
                </header>
                <b>{value}</b>
                <p>{note}</p>
              </section>
            ))}
          </div>

          <section className="nma-card nma-seo">
            <header className="nma-card__head">
              <div>
                <h2>Search Console</h2>
                <p>Compared with the 28 days before. Click a site for its top searches.</p>
              </div>
            </header>
            {sites?.length ? (
              <div className="nma-tablewrap">
                <table className="nma-table">
                  <thead>
                    <tr>
                      <th>Site</th>
                      <th>Clicks</th>
                      <th>Impressions</th>
                      <th>CTR</th>
                      <th>Position</th>
                    </tr>
                  </thead>
                  {sites.map((s) => (
                    <tbody key={s.url}>
                      <tr>
                        <td>
                          <button aria-expanded={open === s.url} className="nma-link" onClick={() => setOpen(open === s.url ? "" : s.url)} type="button">
                            {siteName(s.url)}
                          </button>
                          {s.error ? <small className="nma-down">{s.error}</small> : null}
                        </td>
                        <td>
                          {num(s.current.clicks)} <Change before={s.previous.clicks} now={s.current.clicks} />
                        </td>
                        <td>
                          {num(s.current.impressions)} <Change before={s.previous.impressions} now={s.current.impressions} />
                        </td>
                        <td>{(s.current.ctr * 100).toFixed(1)}%</td>
                        <td>
                          {s.current.position.toFixed(1)} <Change before={s.previous.position} lowerIsBetter now={s.current.position} />
                        </td>
                      </tr>
                      {open === s.url ? (
                        s.queries.length ? (
                          s.queries.map((q) => (
                            <tr className="is-sub" key={q.query}>
                              <td>{q.query}</td>
                              <td>{num(q.clicks)}</td>
                              <td>{num(q.impressions)}</td>
                              <td>{(q.ctr * 100).toFixed(1)}%</td>
                              <td>{q.position.toFixed(1)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr className="is-sub">
                            <td colSpan={5}>No search queries recorded.</td>
                          </tr>
                        )
                      ) : null}
                    </tbody>
                  ))}
                </table>
              </div>
            ) : (
              <p className="nma-empty">{sites ? "No verified sites on this Google account." : "Not loaded."}</p>
            )}
          </section>

          <section className="nma-card nma-seo">
            <header className="nma-card__head">
              <div>
                <h2>Google Analytics</h2>
                <p>Every GA4 property you can open</p>
              </div>
            </header>
            {properties?.length ? (
              <div className="nma-tablewrap">
                <table className="nma-table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Active users</th>
                      <th>Sessions</th>
                      <th>Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {properties.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.name}
                          <small className="nma-muted">{p.account}</small>
                          {p.error ? <small className="nma-down">{p.error}</small> : null}
                        </td>
                        <td>
                          {num(p.users)} <Change before={p.previousUsers} now={p.users} />
                        </td>
                        <td>{num(p.sessions)}</td>
                        <td>{num(p.views)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="nma-empty">{properties ? "No GA4 properties on this Google account." : "Not loaded."}</p>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
