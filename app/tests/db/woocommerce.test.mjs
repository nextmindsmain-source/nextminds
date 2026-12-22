import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { contactToWooCustomer, orderToWoo, parseCsv, productToWoo, productsToWooCsv, wooCsvToProducts, wooCustomerToContact, wooToOrder, wooToProduct } from "../../src/platform/woocommerce/mapping.ts";

const product = { id: "p1", name: "Mug", slug: "mug", sku: "MUG-1", description: "A mug", price: 18, compare_at_price: 24, tax_class: "standard", track_inventory: true, stock: 12, images: ["https://x.test/a.jpg"], attributes: { Colour: ["Red", "Blue"] }, status: "active", external_refs: {} };

describe("WooCommerce product mapping", () => {
  it("turns a compare-at price into regular and sale prices", () => {
    const w = productToWoo(product);
    assert.equal(w.regular_price, "24.00");
    assert.equal(w.sale_price, "18.00");
    assert.equal(w.status, "publish");
    assert.equal(w.stock_quantity, 12);
    assert.equal(w.tax_class, "");
  });
  it("round trips through WooCommerce's format", () => {
    const back = wooToProduct(productToWoo(product));
    for (const k of ["name", "sku", "price", "compare_at_price", "stock", "status", "tax_class"]) assert.equal(back[k], product[k], k);
    assert.deepEqual(back.images, product.images);
    assert.deepEqual(back.attributes, product.attributes);
  });
  it("marks a product with variants as variable", () => assert.equal(productToWoo(product, [{ id: "v" }]).type, "variable"));
  it("keeps the WooCommerce id so a re-import updates instead of duplicating", () => {
    assert.equal(wooToProduct({ id: 77, name: "X", regular_price: "5" }).external_refs.woocommerce.id, 77);
    assert.equal(productToWoo({ ...product, external_refs: { woocommerce: { id: 77 } } }).id, 77);
  });
  it("strips HTML from descriptions and clamps stock", () => {
    const p = wooToProduct({ name: "X", description: "<p>Hello <b>you</b></p>", regular_price: "5", manage_stock: true, stock_quantity: -3 });
    assert.equal(p.description, "Hello you");
    assert.equal(p.stock, 0);
  });
});

describe("WooCommerce orders and customers", () => {
  const order = { id: "o1", number: "1001", status: "shipped", currency: "CAD", subtotal: 40, discount: 5, tax: 4.55, shipping: 8, total: 47.55, coupon_code: "SAVE5", notes: "Leave at door", shipping_address: { city: "Toronto" }, billing_address: { city: "Toronto" }, external_refs: {} };
  const items = [{ name: "Mug", sku: "MUG-1", quantity: 2, unit_price: 20 }];
  it("maps statuses both ways and keeps statuses Woo lacks", () => {
    const w = orderToWoo(order, items);
    assert.equal(w.status, "completed");
    const back = wooToOrder({ ...w, id: 5, number: "5", total: "47.55", total_tax: "4.55", discount_total: "5" });
    assert.equal(back.order.status, "shipped");
    assert.equal(back.items[0].quantity, 2);
    assert.equal(back.items[0].unit_price, 20);
    assert.equal(back.order.shipping, 8);
    assert.equal(back.order.number, "WC-5");
  });
  it("maps an ordinary Woo order", () => {
    const { order: o } = wooToOrder({ id: 9, status: "processing", total: "10.00", total_tax: "1.00", line_items: [{ name: "A", quantity: 1, subtotal: "9.00" }], billing: { email: "A@B.com" } });
    assert.equal(o.status, "paid");
    assert.equal(wooToOrder({ id: 9, billing: { email: "A@B.com" } }).customerEmail, "a@b.com");
  });
  it("maps customers", () => {
    const c = wooCustomerToContact({ id: 3, email: "Ann@Example.com", first_name: "Ann", last_name: "Lee", billing: { phone: "555" } });
    assert.equal(c.full_name, "Ann Lee");
    assert.equal(c.email, "ann@example.com");
    assert.equal(contactToWooCustomer({ id: "c", full_name: "Ann Lee", email: "ann@example.com" }).last_name, "Lee");
  });
});

describe("WooCommerce CSV", () => {
  it("parses quotes, commas and line breaks", () => assert.deepEqual(parseCsv('a,"b,c","d ""e"""\r\n1,2,3\n'), [["a", "b,c", 'd "e"'], ["1", "2", "3"]]));
  it("exports then re-imports products", () => {
    const csv = productsToWooCsv([product], [{ id: "c1", name: "Kitchen" }]);
    const { products } = wooCsvToProducts(csv);
    assert.equal(products.length, 1);
    assert.equal(products[0].product.name, "Mug");
    assert.equal(products[0].product.price, 18);
    assert.equal(products[0].product.compare_at_price, 24);
  });
  it("skips variation rows and rejects other files", () => {
    const csv = "ID,Type,SKU,Name,Regular price\n1,variable,A,Shirt,10\n2,variation,A-1,Shirt - L,10\n";
    const r = wooCsvToProducts(csv);
    assert.equal(r.products.length, 1);
    assert.equal(r.skipped, 1);
    assert.throws(() => wooCsvToProducts("foo,bar\n1,2"), /Name column/);
  });
});
