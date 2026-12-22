// Translates between NextMinds' own ecommerce records and WooCommerce's public formats.
// Our tables never depend on WooCommerce's schema: everything WooCommerce-specific lives here and in each row's `external_refs.woocommerce`.
//
// Orders: WooCommerce may store orders in High-Performance Order Storage (its own order tables) or in the legacy posts tables.
// The REST API (wc/v3/orders) hides that difference, so this layer only speaks REST-shaped JSON and never reads posts or postmeta.
// Source of truth for field names: https://woocommerce.github.io/woocommerce-rest-api-docs/

export type Row = Record<string, unknown>;
const num = (v: unknown) => (v === "" || v == null ? 0 : Number(v) || 0);
const str = (v: unknown) => (v == null ? "" : String(v));
const money = (v: unknown) => num(v).toFixed(2);
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";

// ── Status tables ───────────────────────────────────────────────────────────
const PRODUCT_TO_WOO: Record<string, string> = { draft: "draft", active: "publish", archived: "private" };
const PRODUCT_FROM_WOO: Record<string, string> = { publish: "active", draft: "draft", pending: "draft", private: "archived", trash: "archived" };
const ORDER_TO_WOO: Record<string, string> = { pending: "pending", paid: "processing", processing: "processing", shipped: "completed", completed: "completed", cancelled: "cancelled", refunded: "refunded" };
const ORDER_FROM_WOO: Record<string, string> = { pending: "pending", "on-hold": "pending", processing: "paid", completed: "completed", cancelled: "cancelled", refunded: "refunded", failed: "cancelled", trash: "cancelled" };

// ── Products ────────────────────────────────────────────────────────────────
export type WooProduct = {
  id?: number;
  name: string;
  slug?: string;
  type: "simple" | "variable";
  status: string;
  sku?: string;
  regular_price: string;
  sale_price?: string;
  description?: string;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  tax_class?: string;
  images?: { id?: number; src: string }[];
  categories?: { id?: number; name?: string; slug?: string }[];
  attributes?: { name: string; options: string[]; visible?: boolean; variation?: boolean }[];
  meta_data?: { key: string; value: unknown }[];
};

export type WooVariation = { id?: number; sku?: string; regular_price: string; manage_stock?: boolean; stock_quantity?: number | null; attributes?: { name: string; option: string }[] };

/** A product with a compare-at price on sale is a Woo regular price plus a sale price. */
export function productToWoo(p: Row, variants: Row[] = [], category?: Row): WooProduct {
  const compare = p.compare_at_price == null ? null : num(p.compare_at_price);
  const onSale = compare !== null && compare > num(p.price);
  const attributes = Object.entries((p.attributes as Record<string, unknown> | null) ?? {}).map(([name, v]) => ({ name, options: Array.isArray(v) ? v.map(str) : [str(v)], visible: true, variation: variants.length > 0 }));
  const ref = (p.external_refs as { woocommerce?: { id?: number } } | null)?.woocommerce;
  return {
    ...(ref?.id ? { id: ref.id } : {}),
    name: str(p.name),
    slug: str(p.slug) || undefined,
    type: variants.length ? "variable" : "simple",
    status: PRODUCT_TO_WOO[str(p.status)] ?? "draft",
    sku: str(p.sku) || undefined,
    regular_price: money(onSale ? compare : p.price),
    sale_price: onSale ? money(p.price) : "",
    description: str(p.description),
    manage_stock: Boolean(p.track_inventory),
    stock_quantity: p.track_inventory ? num(p.stock) : null,
    tax_class: str(p.tax_class) === "standard" ? "" : str(p.tax_class),
    images: ((p.images as string[] | null) ?? []).map((src) => ({ src })),
    categories: category ? [{ ...((category.external_refs as { woocommerce?: { id?: number } } | null)?.woocommerce?.id ? { id: (category.external_refs as { woocommerce: { id: number } }).woocommerce.id } : {}), name: str(category.name), slug: str(category.slug) }] : [],
    attributes,
    meta_data: [{ key: "_nextminds_id", value: str(p.id) }],
  };
}

export function wooToProduct(w: Partial<WooProduct> & Row): Row {
  const regular = num(w.regular_price);
  const sale = w.sale_price === "" || w.sale_price == null ? null : num(w.sale_price);
  const onSale = sale !== null && sale > 0 && sale < regular;
  const attributes: Record<string, string[]> = {};
  for (const a of w.attributes ?? []) attributes[str(a.name)] = (a.options ?? []).map(str);
  const name = str(w.name).trim() || "Untitled product";
  return {
    name,
    slug: slugify(str(w.slug) || name),
    sku: str(w.sku) || null,
    description: str(w.description).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
    price: onSale ? sale : regular,
    compare_at_price: onSale ? regular : null,
    tax_class: str(w.tax_class) || "standard",
    track_inventory: Boolean(w.manage_stock),
    stock: Math.max(0, Math.trunc(num(w.stock_quantity))),
    images: (w.images ?? []).map((i) => str(i.src)).filter(Boolean),
    attributes,
    status: PRODUCT_FROM_WOO[str(w.status)] ?? "draft",
    external_refs: w.id ? { woocommerce: { id: w.id } } : {},
  };
}

export function variantToWoo(v: Row): WooVariation {
  const ref = (v.external_refs as { woocommerce?: { id?: number } } | null)?.woocommerce;
  return {
    ...(ref?.id ? { id: ref.id } : {}),
    sku: str(v.sku) || undefined,
    regular_price: money(v.price),
    manage_stock: v.stock != null,
    stock_quantity: v.stock == null ? null : num(v.stock),
    attributes: Object.entries((v.options as Record<string, unknown> | null) ?? {}).map(([name, option]) => ({ name, option: str(option) })),
  };
}

export function wooToVariant(w: Partial<WooVariation> & Row, parentName: string): Row {
  const options: Record<string, string> = {};
  for (const a of w.attributes ?? []) options[str(a.name)] = str(a.option);
  return {
    name: Object.values(options).join(" / ") || parentName,
    sku: str(w.sku) || null,
    price: num(w.regular_price),
    stock: Math.max(0, Math.trunc(num(w.stock_quantity))),
    options,
    external_refs: w.id ? { woocommerce: { id: w.id } } : {},
  };
}

// ── Categories ──────────────────────────────────────────────────────────────
export const categoryToWoo = (c: Row, parent?: Row) => ({
  name: str(c.name),
  slug: str(c.slug) || undefined,
  ...((parent?.external_refs as { woocommerce?: { id?: number } } | null)?.woocommerce?.id ? { parent: (parent!.external_refs as { woocommerce: { id: number } }).woocommerce.id } : {}),
});
export const wooToCategory = (w: Row): Row => ({ name: str(w.name), slug: slugify(str(w.slug) || str(w.name)), external_refs: w.id ? { woocommerce: { id: w.id } } : {} });

// ── Customers ───────────────────────────────────────────────────────────────
export function contactToWooCustomer(c: Row) {
  const [first, ...rest] = str(c.full_name).split(" ");
  return { email: str(c.email), first_name: first ?? "", last_name: rest.join(" "), billing: { first_name: first ?? "", last_name: rest.join(" "), email: str(c.email), phone: str(c.phone) }, meta_data: [{ key: "_nextminds_id", value: str(c.id) }] };
}
export function wooCustomerToContact(w: Row): Row {
  const billing = (w.billing as Row | undefined) ?? {};
  const full = [str(w.first_name) || str(billing.first_name), str(w.last_name) || str(billing.last_name)].filter(Boolean).join(" ") || str(w.username) || str(w.email);
  return { full_name: full, email: str(w.email).toLowerCase() || null, phone: str(billing.phone) || null, lifecycle_stage: "customer", source: "woocommerce", external_refs: w.id ? { woocommerce: { id: w.id } } : {} };
}

// ── Orders ──────────────────────────────────────────────────────────────────
const addr = (a: unknown): Row => (a && typeof a === "object" ? (a as Row) : {});

export function orderToWoo(o: Row, items: Row[], contact?: Row) {
  const ship = addr(o.shipping_address);
  const bill = addr(o.billing_address);
  const ref = (o.external_refs as { woocommerce?: { id?: number } } | null)?.woocommerce;
  return {
    ...(ref?.id ? { id: ref.id } : {}),
    status: ORDER_TO_WOO[str(o.status)] ?? "pending",
    currency: str(o.currency) || "CAD",
    customer_note: str(o.notes),
    billing: { ...bill, ...(contact ? { email: str(contact.email), phone: str(contact.phone) } : {}) },
    shipping: ship,
    line_items: items.map((i) => ({ name: str(i.name), sku: str(i.sku), quantity: num(i.quantity), price: num(i.unit_price), subtotal: money(num(i.quantity) * num(i.unit_price)), total: money(num(i.quantity) * num(i.unit_price)) })),
    shipping_lines: num(o.shipping) ? [{ method_title: "Shipping", total: money(o.shipping) }] : [],
    coupon_lines: o.coupon_code ? [{ code: str(o.coupon_code), discount: money(o.discount) }] : [],
    meta_data: [{ key: "_nextminds_order_number", value: str(o.number) }, { key: "_nextminds_status", value: str(o.status) }],
  };
}

export function wooToOrder(w: Row): { order: Row; items: Row[]; customerEmail: string | null } {
  const lines = ((w.line_items as Row[] | undefined) ?? []).map((l) => ({ name: str(l.name), sku: str(l.sku) || null, quantity: Math.max(1, Math.trunc(num(l.quantity))), unit_price: num(l.quantity) ? num(l.subtotal) / num(l.quantity) : num(l.price) }));
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const shipping = ((w.shipping_lines as Row[] | undefined) ?? []).reduce((s, l) => s + num(l.total), 0);
  const total = num(w.total);
  const tax = num(w.total_tax);
  const discount = num(w.discount_total);
  // A status we set ourselves (e.g. "shipped") travels in meta so a round trip does not lose it.
  const kept = ((w.meta_data as { key: string; value: unknown }[] | undefined) ?? []).find((m) => m.key === "_nextminds_status")?.value;
  const wooStatus = str(w.status);
  const status = kept && ORDER_TO_WOO[str(kept)] === wooStatus ? str(kept) : (ORDER_FROM_WOO[wooStatus] ?? "pending");
  const billing = addr(w.billing);
  return {
    order: {
      number: `WC-${str(w.number ?? w.id)}`,
      status,
      currency: str(w.currency) || "CAD",
      subtotal: Number(subtotal.toFixed(2)),
      discount,
      tax,
      shipping,
      total,
      coupon_code: str(((w.coupon_lines as Row[] | undefined) ?? [])[0]?.code) || null,
      shipping_address: addr(w.shipping),
      billing_address: billing,
      notes: str(w.customer_note),
      external_refs: w.id ? { woocommerce: { id: w.id } } : {},
      ...(w.date_created_gmt ? { created_at: `${str(w.date_created_gmt)}Z` } : {}),
    },
    items: lines,
    customerEmail: str(billing.email).toLowerCase() || null,
  };
}

// ── CSV (WooCommerce's built-in product importer and exporter) ──────────────
export const WOO_CSV_COLUMNS = ["ID", "Type", "SKU", "Name", "Published", "Description", "Tax class", "In stock?", "Stock", "Regular price", "Sale price", "Categories", "Images"] as const;

function csvCell(v: unknown) {
  const s = str(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function productsToWooCsv(products: Row[], categories: Row[], variantsByProduct: Record<string, Row[]> = {}) {
  const catName = (id: unknown) => str(categories.find((c) => c.id === id)?.name);
  const rows = products.map((p) => {
    const w = productToWoo(p, variantsByProduct[str(p.id)] ?? []);
    return [w.id ?? "", w.type, w.sku ?? "", w.name, w.status === "publish" ? 1 : w.status === "draft" ? 0 : -1, w.description ?? "", w.tax_class ?? "", Number(p.stock) > 0 || !p.track_inventory ? 1 : 0, p.track_inventory ? num(p.stock) : "", w.regular_price, w.sale_price ?? "", catName(p.category_id), (w.images ?? []).map((i) => i.src).join(", ")];
  });
  return [WOO_CSV_COLUMNS.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

/** A forgiving CSV reader: quotes, escaped quotes, CRLF and a leading byte-order mark. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

/** Reads a WooCommerce product export. Variation rows are skipped (their parent product is imported); the count is returned so the screen can say so. */
export function wooCsvToProducts(text: string): { products: { product: Row; category: string }[]; skipped: number } {
  const [head, ...body] = parseCsv(text);
  if (!head) return { products: [], skipped: 0 };
  const idx = (name: string) => head.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  const col = { type: idx("Type"), sku: idx("SKU"), name: idx("Name"), pub: idx("Published"), desc: idx("Description"), tax: idx("Tax class"), stock: idx("Stock"), reg: idx("Regular price"), sale: idx("Sale price"), cats: idx("Categories"), img: idx("Images"), id: idx("ID") };
  if (col.name < 0) throw new Error("This doesn't look like a WooCommerce product export: there is no Name column.");
  const out: { product: Row; category: string }[] = [];
  let skipped = 0;
  for (const r of body) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    if (get(col.type).toLowerCase() === "variation") {
      skipped++;
      continue;
    }
    if (!get(col.name)) continue;
    const pub = get(col.pub);
    out.push({
      product: wooToProduct({
        id: col.id >= 0 && get(col.id) ? Number(get(col.id)) : undefined,
        name: get(col.name),
        sku: get(col.sku),
        description: get(col.desc),
        status: pub === "1" ? "publish" : pub === "-1" ? "private" : "draft",
        regular_price: get(col.reg) || "0",
        sale_price: get(col.sale),
        manage_stock: get(col.stock) !== "",
        stock_quantity: get(col.stock) === "" ? null : Number(get(col.stock)),
        tax_class: get(col.tax),
        images: get(col.img).split(/\s*,\s*/).filter(Boolean).map((src) => ({ src })),
      }),
      category: get(col.cats).split(",")[0]?.split(">").pop()?.trim() ?? "",
    });
  }
  return { products: out, skipped };
}
