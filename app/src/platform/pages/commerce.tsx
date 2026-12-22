import { DownloadSimple, UploadSimple } from "@phosphor-icons/react";
import { useRef, useState } from "react";

import { PageHead, useToast } from "@/components/admin/ui";
import { supabase } from "@/lib/supabase";

import { EntityPage } from "../crud";
import { usePlatform } from "../context";
import { entityByKey, type Row } from "../entities";
import { useTable } from "../store";
import { contactToWooCustomer, orderToWoo, productToWoo, productsToWooCsv, slugify, wooCsvToProducts, wooCustomerToContact, wooToOrder, wooToProduct } from "../woocommerce/mapping";

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([type.includes("csv") ? "\uFEFF" + text : text], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Kind = "products" | "customers" | "orders";
type Preview = { kind: Kind; count: number; skipped: number; note: string; run: () => Promise<number> };

export function WooCommercePage() {
  const { org, mode, can } = usePlatform();
  const toast = useToast();
  const products = useTable("products");
  const categories = useTable("categories_shop");
  const contacts = useTable("customers");
  const orders = useTable("orders");
  const file = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>("products");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const canImport = can("ecommerce.create");
  const live = mode === "live";

  const orderItems = async (): Promise<Record<string, Row[]>> => {
    if (!live || !orders.rows.length) return {};
    const { data } = await supabase().from("order_items").select("*").eq("org_id", org.id);
    const by: Record<string, Row[]> = {};
    for (const i of (data as Row[] | null) ?? []) (by[String(i.order_id)] ||= []).push(i);
    return by;
  };

  const exportProducts = (as: "csv" | "json") => {
    if (as === "csv") return download("woocommerce-products.csv", productsToWooCsv(products.rows, categories.rows), "text/csv");
    const cat = (id: unknown) => categories.rows.find((c) => c.id === id);
    download("woocommerce-products.json", JSON.stringify(products.rows.map((p) => productToWoo(p, [], cat(p.category_id))), null, 2), "application/json");
  };
  const exportCustomers = () => download("woocommerce-customers.json", JSON.stringify(contacts.rows.filter((c) => c.email).map(contactToWooCustomer), null, 2), "application/json");
  const exportOrders = async () => {
    const items = await orderItems();
    download("woocommerce-orders.json", JSON.stringify(orders.rows.map((o) => orderToWoo(o, items[String(o.id)] ?? [], contacts.rows.find((c) => c.id === o.contact_id))), null, 2), "application/json");
  };

  const uniqueSlug = (base: string, taken: Set<string>) => {
    let s = slugify(base);
    for (let n = 2; taken.has(s); n++) s = `${slugify(base)}-${n}`;
    taken.add(s);
    return s;
  };

  const readFile = async (f: File) => {
    setPreview(null);
    try {
      if (f.size > 5 * 1024 * 1024) throw new Error("That file is over 5 MB. Split the export into smaller files.");
      const text = await f.text();
      const isCsv = /\.csv$/i.test(f.name);
      const json = isCsv ? null : (JSON.parse(text) as Row[] | Row);
      const list = Array.isArray(json) ? json : json ? [json] : [];

      if (kind === "products") {
        const parsed = isCsv ? wooCsvToProducts(text) : { products: list.map((w) => ({ product: wooToProduct(w as never), category: String(((w.categories as Row[] | undefined) ?? [])[0]?.name ?? "") })), skipped: 0 };
        if (!parsed.products.length) throw new Error("No products found in that file.");
        const skus = new Set(products.rows.map((p) => String(p.sku ?? "")).filter(Boolean));
        const slugs = new Set(products.rows.map((p) => String(p.slug)));
        const fresh = parsed.products.filter((p) => !p.product.sku || !skus.has(String(p.product.sku)));
        setPreview({
          kind, count: fresh.length, skipped: parsed.skipped + (parsed.products.length - fresh.length),
          note: `${parsed.products.length - fresh.length} already exist by SKU and are left untouched.${parsed.skipped ? ` ${parsed.skipped} variation rows were skipped; their parent products are imported.` : ""}`,
          run: async () => {
            const catIds = new Map(categories.rows.map((c) => [String(c.name).toLowerCase(), String(c.id)]));
            let made = 0;
            for (const { product, category } of fresh) {
              let category_id: string | null = category ? (catIds.get(category.toLowerCase()) ?? null) : null;
              if (category && !category_id && live) {
                const { data } = await supabase().from("product_categories").insert({ org_id: org.id, name: category, slug: uniqueSlug(category, new Set(categories.rows.map((c) => String(c.slug)))) }).select("id").single();
                category_id = (data as { id: string } | null)?.id ?? null;
                if (category_id) catIds.set(category.toLowerCase(), category_id);
              }
              await products.create({ ...product, slug: uniqueSlug(String(product.name), slugs), category_id: category_id ?? "" });
              made++;
            }
            return made;
          },
        });
      } else if (kind === "customers") {
        if (!list.length) throw new Error("No customers found in that file.");
        const have = new Set(contacts.rows.map((c) => String(c.email ?? "").toLowerCase()));
        const fresh = list.map(wooCustomerToContact).filter((c) => c.email && !have.has(String(c.email)));
        setPreview({ kind, count: fresh.length, skipped: list.length - fresh.length, note: `${list.length - fresh.length} have no email or already exist and are left untouched.`, run: async () => { for (const c of fresh) await contacts.create(c); return fresh.length; } });
      } else {
        if (!list.length) throw new Error("No orders found in that file.");
        if (!live) throw new Error("Order import needs the platform database. The preview doesn't store order lines.");
        const have = new Set(orders.rows.map((o) => String(o.number)));
        const fresh = list.map(wooToOrder).filter((o) => !have.has(String(o.order.number)));
        setPreview({
          kind, count: fresh.length, skipped: list.length - fresh.length, note: `${list.length - fresh.length} were imported before and are left untouched.`,
          run: async () => {
            for (const { order, items, customerEmail } of fresh) {
              const contact = customerEmail ? contacts.rows.find((c) => String(c.email ?? "").toLowerCase() === customerEmail) : undefined;
              const { data, error } = await supabase().from("orders").insert({ ...order, org_id: org.id, contact_id: contact?.id ?? null }).select("id").single();
              if (error) throw new Error(error.message);
              if (items.length) {
                const { error: e2 } = await supabase().from("order_items").insert(items.map((i) => ({ ...i, org_id: org.id, order_id: (data as { id: string }).id })));
                if (e2) throw new Error(e2.message);
              }
            }
            await orders.reload();
            return fresh.length;
          },
        });
      }
    } catch (e) {
      toast(e instanceof SyntaxError ? "That file isn't valid JSON or CSV." : e instanceof Error ? e.message : "Could not read the file.", "err");
    }
  };

  const confirm = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      const n = await preview.run();
      toast(`Imported ${n} ${preview.kind}.`);
      setPreview(null);
      if (file.current) file.current.value = "";
    } catch (e) {
      toast(e instanceof Error ? e.message : "The import stopped part way.", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead sub="Move products, customers and orders between WooCommerce and NextMinds with WooCommerce's own file formats. NextMinds does not depend on WooCommerce." title="WooCommerce integration" />
      <div className="nmp-panels">
        <section className="nma-card nmp-panel">
          <h2>Export to WooCommerce</h2>
          <p>Products open directly in WooCommerce's importer (Products → Import). Customers and orders are JSON in the shape of the WooCommerce REST API.</p>
          <div className="nmp-actions" style={{ justifyContent: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
            <button className="nma-btn" disabled={!products.rows.length} onClick={() => exportProducts("csv")} type="button"><DownloadSimple size={16} /> Products (CSV)</button>
            <button className="nma-btn" disabled={!products.rows.length} onClick={() => exportProducts("json")} type="button"><DownloadSimple size={16} /> Products (JSON)</button>
            <button className="nma-btn" disabled={!contacts.rows.length} onClick={exportCustomers} type="button"><DownloadSimple size={16} /> Customers (JSON)</button>
            <button className="nma-btn" disabled={!orders.rows.length} onClick={() => void exportOrders()} type="button"><DownloadSimple size={16} /> Orders (JSON)</button>
          </div>
        </section>
        <section className="nma-card nmp-panel">
          <h2>Import from WooCommerce</h2>
          <p>Export from WooCommerce (Products → Export gives CSV; the REST API gives JSON), choose what it contains, and review before anything is saved.</p>
          <div className="nmp-dropzone">
            <select aria-label="What the file contains" onChange={(e) => { setKind(e.target.value as Kind); setPreview(null); }} value={kind}>
              <option value="products">Products (CSV or JSON)</option>
              <option value="customers">Customers (JSON)</option>
              <option value="orders">Orders (JSON)</option>
            </select>
            <input accept={kind === "products" ? ".csv,.json" : ".json"} aria-label="Choose a file" disabled={!canImport} onChange={(e) => e.target.files?.[0] && void readFile(e.target.files[0])} ref={file} type="file" />
          </div>
          {preview ? (
            <div role="status">
              <p><b style={{ color: "var(--nma-ink)" }}>{preview.count} {preview.kind}</b> ready to import. {preview.note}</p>
              <button className="nma-btn nma-btn--primary" disabled={busy || preview.count === 0} onClick={() => void confirm()} type="button"><UploadSimple size={16} /> {busy ? "Importing…" : `Import ${preview.count}`}</button>
            </div>
          ) : null}
        </section>
        <section className="nma-card nmp-panel">
          <h2>How fields line up</h2>
          <ul>
            <li>Compare-at price becomes WooCommerce's regular price; our price becomes its sale price.</li>
            <li>Our draft, active and archived become WooCommerce draft, published and private.</li>
            <li>Orders: paid becomes processing. Shipped has no WooCommerce equivalent, so it travels as completed with a note that restores it on re-import.</li>
            <li>Each imported row keeps its WooCommerce id, so importing again will not duplicate it.</li>
            <li>Orders use WooCommerce's REST format, which works whether the store uses High-Performance Order Storage or the older posts tables.</li>
          </ul>
        </section>
        <section className="nma-card nmp-panel">
          <h2>Still to come</h2>
          <ul>
            <li>Live two-way sync over the WooCommerce REST API. It needs the store's API keys, which must be held server-side, so it is not connected yet.</li>
            <li>Product variations and attribute terms are mapped in code but the screens import parent products only.</li>
            <li>Inventory-only sync and image downloading.</li>
          </ul>
        </section>
      </div>
    </>
  );
}

export function IntegrationsPage() {
  const entity = entityByKey("integrations")!;
  return (
    <>
      <EntityPage entity={entity} />
      <section className="nma-card nmp-panel" style={{ marginTop: "1rem" }}>
        <h2>About credentials</h2>
        <p>This list records which services a business uses and whether they are connected. API keys and tokens are never stored here or sent to the browser: they belong in server secrets (Cloudflare Variables and Secrets), or the protected integration_secrets table that only server code can read.</p>
        <p>Providers planned: Stripe or other payment gateways, an email sending provider, WooCommerce REST sync, Google (Search Console and Analytics), OpenRouter and OpenJarvis for the AI assistant. Each shows as pending until its connection is built.</p>
      </section>
    </>
  );
}

export function AssistantPage() {
  const entity = entityByKey("assistant")!;
  return (
    <>
      <EntityPage entity={entity} />
      <section className="nma-card nmp-panel" style={{ marginTop: "1rem" }}>
        <h2>Status</h2>
        <p>Configuration, the knowledge base and conversation records are ready. The website chat widget and the server call to the AI provider are the next step; until then the assistant does not answer visitors.</p>
        <p>Provider keys must be added as server secrets. They are never read by the browser. For internal use, the JARVIS page already talks to OpenRouter and your local OpenJarvis.</p>
      </section>
    </>
  );
}
