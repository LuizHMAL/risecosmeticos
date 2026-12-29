import test from "node:test";
import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

test("GET /api/health returns connected status", async () => {
  const { status, json } = await req("/api/health");
  assert.equal(status, 200);
  assert.equal(json.message, "API rodando");
  assert.equal(json.database, "connected");
});

test("Product full CRUD + search + pagination + validation", async () => {
  // Validation: negative stock rejected
  const badStock = await req("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "Inválido", price: 10, stock: -1 }),
  });
  assert.equal(badStock.status, 400);

  // Create product
  const uniqueName = `Sérum Teste ${Date.now()}`;
  const created = await req("/api/products", {
    method: "POST",
    body: JSON.stringify({
      name: uniqueName,
      description: "Sérum hidratante de teste",
      price: 89.9,
      stock: 15,
      image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400",
    }),
  });
  assert.equal(created.status, 201);
  assert.ok(created.json.id);
  assert.equal(created.json.name, uniqueName);
  assert.equal(created.json.price, 89.9);
  assert.equal(created.json.stock, 15);

  const productId = created.json.id;

  // Read product by ID
  const fetched = await req(`/api/products/${productId}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.json.name, uniqueName);

  // Search paginated list
  const searched = await req(`/api/products?page=1&size=10&search=${encodeURIComponent(uniqueName)}`);
  assert.equal(searched.status, 200);
  assert.ok(searched.json.total >= 1);
  assert.ok(searched.json.data.some((p) => p.id === productId));

  // Update product (CMS edit)
  const updated = await req(`/api/products/${productId}`, {
    method: "PUT",
    body: JSON.stringify({
      name: `${uniqueName} Editado`,
      description: "Descrição atualizada",
      price: 99.5,
      stock: 20,
      image_url: "",
    }),
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.name, `${uniqueName} Editado`);
  assert.equal(updated.json.price, 99.5);
  assert.equal(updated.json.stock, 20);

  // Delete product
  const deleted = await req(`/api/products/${productId}`, { method: "DELETE" });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.json.message, "Produto removido com sucesso");

  // Confirm 404 after delete
  const afterDelete = await req(`/api/products/${productId}`);
  assert.equal(afterDelete.status, 404);
});

test("Customer + Order + Order Products full flow", async () => {
  // Create product
  const prod = await req("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "Batom Fluxo Pedido", price: 50, stock: 10 }),
  });
  assert.equal(prod.status, 201);

  // Create customer
  const cust = await req("/api/customers", {
    method: "POST",
    body: JSON.stringify({ name: "Cliente Teste", email: "cliente@teste.com" }),
  });
  assert.equal(cust.status, 201);

  // Create order
  const order = await req("/api/orders", {
    method: "POST",
    body: JSON.stringify({ customer_id: cust.json.id }),
  });
  assert.equal(order.status, 201);
  const orderId = order.json.order_id;

  // Add product to order
  const addItem = await req(`/api/orders/${orderId}/products`, {
    method: "POST",
    body: JSON.stringify({ product_id: prod.json.id, quantity: 2 }),
  });
  assert.equal(addItem.status, 200);

  // Get order products in Cart
  const cart = await req(`/api/orders/${orderId}/products/Cart`);
  assert.equal(cart.status, 200);
  assert.equal(cart.json.total_amount, 100);
  assert.equal(cart.json.products.length, 1);
  assert.equal(cart.json.products[0].quantity, 2);

  // Update order status
  const statusUpdate = await req(`/api/orders/${orderId}/status`, {
    method: "PUT",
    body: JSON.stringify({ order_status: "Finished" }),
  });
  assert.equal(statusUpdate.status, 200);

  // Remove product from order
  const removeItem = await req(`/api/orders/${orderId}/products`, {
    method: "DELETE",
    body: JSON.stringify({ product_id: prod.json.id, quantity: 2 }),
  });
  assert.equal(removeItem.status, 200);

  // Cleanup
  assert.equal((await req(`/api/orders/${orderId}`, { method: "DELETE" })).status, 200);
  assert.equal((await req(`/api/products/${prod.json.id}`, { method: "DELETE" })).status, 200);
  assert.equal((await req(`/api/customers/${cust.json.id}`, { method: "DELETE" })).status, 200);
});

test("Not found routes return 404", async () => {
  assert.equal((await req("/api/products/99999999")).status, 404);
  assert.equal((await req("/api/customers/99999999")).status, 404);
  assert.equal((await req("/api/orders/99999999/products/Cart")).status, 404);
});

test("Brands and Categories endpoints and product filtering", async () => {
  const brandsRes = await req("/api/brands");
  assert.equal(brandsRes.status, 200);
  assert.ok(Array.isArray(brandsRes.json));
  const natura = brandsRes.json.find((b) => b.slug === "natura");
  const demillus = brandsRes.json.find((b) => b.slug === "demillus");
  assert.ok(natura, "Natura brand should exist");
  assert.ok(demillus, "DeMillus brand should exist");

  const catsRes = await req("/api/categories");
  assert.equal(catsRes.status, 200);
  assert.ok(Array.isArray(catsRes.json));
  const perfumaria = catsRes.json.find((c) => c.slug === "perfumaria");
  assert.ok(perfumaria, "Perfumaria category should exist");

  // Filter products by brand=natura
  const naturaProducts = await req("/api/products?brand=natura&size=50");
  assert.equal(naturaProducts.status, 200);
  assert.ok(naturaProducts.json.total >= 1);
  assert.ok(naturaProducts.json.data.every((p) => p.brand_slug === "natura"));

  // Filter products by brand=natura & category=perfumaria
  const naturaPerfumes = await req("/api/products?brand=natura&category=perfumaria&size=50");
  assert.equal(naturaPerfumes.status, 200);
  assert.ok(naturaPerfumes.json.total >= 1);
  assert.ok(
    naturaPerfumes.json.data.every(
      (p) => p.brand_slug === "natura" && p.category_slug === "perfumaria"
    )
  );
});

test("WhatsApp Checkout -> Admin Review -> Approve (stock decrement) -> Invoice SEFAZ-MG", async () => {
  // Create temporary product with stock 5
  const prod = await req("/api/products", {
    method: "POST",
    body: JSON.stringify({
      name: "Produto Checkout Teste",
      price: 60.0,
      stock: 5,
    }),
  });
  assert.equal(prod.status, 201);
  const productId = prod.json.id;

  // 1. Checkout creates PENDING_REVIEW order and WhatsApp URL
  const checkout = await req("/api/checkout", {
    method: "POST",
    body: JSON.stringify({
      customer_name: "Maria Silva",
      customer_email: "maria@mg.com",
      customer_phone: "31999998888",
      delivery_address: "Rua Bahia, 100 - Belo Horizonte/MG",
      notes: "Entregar à tarde",
      items: [{ product_id: productId, quantity: 2 }],
    }),
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.json.order.status, "PENDING_REVIEW");
  assert.equal(checkout.json.order.total_amount, 120);
  assert.ok(checkout.json.order.order_code.startsWith("RSB-"));
  assert.ok(checkout.json.whatsapp_url.startsWith("https://wa.me/"));

  const orderId = checkout.json.order.id;

  // 2. List in admin review queue
  const reviewList = await req("/api/orders/review");
  assert.equal(reviewList.status, 200);
  assert.ok(reviewList.json.some((o) => o.id === orderId));

  // 3. Approve order -> stock drops from 5 to 3
  const approved = await req(`/api/orders/${orderId}/approve`, { method: "POST" });
  assert.equal(approved.status, 200);
  assert.equal(approved.json.status, "APPROVED");

  const prodAfter = await req(`/api/products/${productId}`);
  assert.equal(prodAfter.status, 200);
  assert.equal(prodAfter.json.stock, 3);

  // 4. Emit SEFAZ-MG invoice preview
  const invoice = await req(`/api/orders/${orderId}/invoice`, { method: "POST" });
  assert.equal(invoice.status, 201);
  assert.ok(invoice.json.invoice.invoice_number.startsWith("NF-"));
  assert.ok(invoice.json.invoice.access_key.startsWith("31"));

  // Cleanup
  await req(`/api/orders/${orderId}`, { method: "DELETE" });
  await req(`/api/products/${productId}`, { method: "DELETE" });
});

test("Better Auth health endpoint responds OK", async () => {
  const res = await req("/api/auth/ok");
  assert.equal(res.status, 200);
  assert.ok(res.json?.ok === true || res.json?.status === "ok");
});
