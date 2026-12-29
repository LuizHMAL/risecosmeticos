import type { Brand, Category, Product, ReviewOrder } from "@/types";

export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === "true") return true;
  if (process.env.VERCEL === "1" && !process.env.DATABASE_URL) return true;
  return false;
}

const INITIAL_BRANDS: Brand[] = [
  { id: 1, name: "Natura", slug: "natura" },
  { id: 2, name: "DeMillus", slug: "demillus" },
  { id: 3, name: "Rise Sousa Beauty", slug: "rise-sousa-beauty" },
];

const INITIAL_CATEGORIES: Category[] = [
  { id: 1, name: "Perfumaria", slug: "perfumaria" },
  { id: 2, name: "Corpo e Banho", slug: "corpo-e-banho" },
  { id: 3, name: "Cuidados com a Pele", slug: "cuidados-com-a-pele" },
  { id: 4, name: "Lingerie", slug: "lingerie" },
  { id: 5, name: "Modeladores", slug: "modeladores" },
  { id: 6, name: "Linha Noite", slug: "linha-noite" },
  { id: 7, name: "Maquiagem", slug: "maquiagem" },
];

interface RawDemoProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  ncm?: string;
  brand_id: number | null;
  category_id: number | null;
}

const INITIAL_PRODUCTS: RawDemoProduct[] = [
  {
    id: 1,
    name: "Sérum Facial Vitamina C",
    description: "Hidratação profunda e luminosidade diária com vitamina C pura.",
    price: 79.9,
    stock: 12,
    image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
    brand_id: 3,
    category_id: 3,
  },
  {
    id: 2,
    name: "Natura Kaiak Clássico Desodorante Colônia 100ml",
    description: "Linha Kaiak (Natura MG - Ciclo 01/2027). Fragrância aromática aquosa e refrescante para o dia a dia.",
    price: 109.9,
    stock: 20,
    image_url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 1,
  },
  {
    id: 3,
    name: "Natura Kaiak Aero Masculino 100ml",
    description: "Linha Kaiak (Natura MG - Ciclo 01/2027). Notas tônicas e verdes com frescor intenso.",
    price: 114.9,
    stock: 15,
    image_url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 1,
  },
  {
    id: 4,
    name: "Natura Luna Tradicional Desodorante Colônia 75ml",
    description: "Linha Luna (Natura MG - Ciclo 01/2027). Chipre brasileiro marcante com fundo amadeirado e toque floral.",
    price: 129.9,
    stock: 14,
    image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 1,
  },
  {
    id: 5,
    name: "Natura Luna Radiante Deo Parfum 75ml",
    description: "Linha Luna (Natura MG - Ciclo 01/2027). Fragrância chipre cítrica luminosa com flor de paramela.",
    price: 134.9,
    stock: 12,
    image_url: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 1,
  },
  {
    id: 6,
    name: "Natura Essencial Oud Deo Parfum 100ml",
    description: "Linha Essencial (Natura MG - Ciclo 01/2027). Alta perfumaria amadeirada intensa com madeira Oud e copaíba.",
    price: 179.9,
    stock: 10,
    image_url: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 1,
  },
  {
    id: 7,
    name: "Natura Ekos Polpa Hidratante Corporal Castanha 400ml",
    description: "Linha Ekos (Natura MG - Ciclo 01/2027). Bioativos da Amazônia para nutrição profunda e pele macia.",
    price: 74.9,
    stock: 25,
    image_url: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 2,
  },
  {
    id: 8,
    name: "Natura Ekos Óleo Trifásico Maracujá 200ml",
    description: "Linha Ekos (Natura MG - Ciclo 01/2027). Ação desodorante e hidratação perfumada com óleo bruto de maracujá.",
    price: 69.9,
    stock: 18,
    image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 2,
  },
  {
    id: 9,
    name: "Natura Tododia Hidratante Cereja e Avelã 400ml",
    description: "Linha Tododia (Natura MG - Ciclo 01/2027). Nutrição prebiótica que se adapta às necessidades da sua pele.",
    price: 59.9,
    stock: 30,
    image_url: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 2,
  },
  {
    id: 10,
    name: "Natura Tododia Caixa de Sabonetes em Barra (5 un.)",
    description: "Linha Tododia (Natura MG - Ciclo 01/2027). Sabonetes vegetais cremosos com fragrância suave.",
    price: 34.9,
    stock: 40,
    image_url: "https://images.unsplash.com/photo-1600857062241-98e5dba7f214?w=600&auto=format&fit=crop&q=80",
    brand_id: 1,
    category_id: 2,
  },
  {
    id: 11,
    name: "DeMillus Sutiã Olimpo com Aro e Renda",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Taças em espuma moldada com detalhe em renda elástica de alta sustentação.",
    price: 64.99,
    stock: 22,
    image_url: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 4,
  },
  {
    id: 12,
    name: "DeMillus Sutiã Habella Sem Aro Conforto",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Modelagem anatômica sem aro, ideal para o uso diário com conforto.",
    price: 49.99,
    stock: 28,
    image_url: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 4,
  },
  {
    id: 13,
    name: "DeMillus Sutiã Vivace Redutor Reforçado",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Alças largas e base reforçada para sustentação segura.",
    price: 72.99,
    stock: 16,
    image_url: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 4,
  },
  {
    id: 14,
    name: "DeMillus Calcinha Biquíni Pele de Seda",
    description: "Linha Calcinhas DeMillus (Campanha Atual MG). Microfibra ultraleve com toque acetinado e acabamento sem marcar.",
    price: 29.99,
    stock: 35,
    image_url: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 4,
  },
  {
    id: 15,
    name: "DeMillus Calcinha Clássica Xamego Algodão",
    description: "Linha Calcinhas DeMillus (Campanha Atual MG). Confeccionada em algodão respirável com elástico suave na cintura.",
    price: 31.99,
    stock: 32,
    image_url: "https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 4,
  },
  {
    id: 16,
    name: "DeMillus Cinta Modeladora Alta Med Compressão",
    description: "Linha Modeladores DeMillus (Campanha Atual MG). Alta compressão abdominal e lombar com tecido cetinete resistente.",
    price: 89.99,
    stock: 14,
    image_url: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 5,
  },
  {
    id: 17,
    name: "DeMillus Shortdoll Apricot Linha Noite",
    description: "Linha Noite DeMillus (Campanha Atual MG). Conjunto leve de blusa e short com toque macio para noites confortáveis.",
    price: 68.99,
    stock: 18,
    image_url: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 6,
  },
  {
    id: 18,
    name: "DeMillus Camisola Curta Brigitte com Renda",
    description: "Linha Noite DeMillus (Campanha Atual MG). Camisola curta delicada com detalhes em renda elástica no decote.",
    price: 62.99,
    stock: 15,
    image_url: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=600&auto=format&fit=crop&q=80",
    brand_id: 2,
    category_id: 6,
  },
];

declare global {
  var __riseDemoState:
    | {
        brands: Brand[];
        categories: Category[];
        products: RawDemoProduct[];
        nextProductId: number;
        reviewOrders: ReviewOrder[];
        nextOrderId: number;
        nextInvoiceId: number;
      }
    | undefined;
}

function getState() {
  if (!globalThis.__riseDemoState) {
    globalThis.__riseDemoState = {
      brands: INITIAL_BRANDS.map((b) => ({ ...b })),
      categories: INITIAL_CATEGORIES.map((c) => ({ ...c })),
      products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
      nextProductId: INITIAL_PRODUCTS.length + 1,
      reviewOrders: [],
      nextOrderId: 1,
      nextInvoiceId: 1,
    };
  }
  return globalThis.__riseDemoState;
}

function hydrateProduct(raw: RawDemoProduct): Product {
  const { brands, categories } = getState();
  const brand = brands.find((b) => b.id === raw.brand_id) ?? null;
  const category = categories.find((c) => c.id === raw.category_id) ?? null;
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description,
    price: raw.price,
    stock: raw.stock,
    image_url: raw.image_url,
    ncm: raw.ncm ?? "33049990",
    brand_id: brand ? brand.id : null,
    brand_name: brand ? brand.name : null,
    brand_slug: brand ? brand.slug : null,
    category_id: category ? category.id : null,
    category_name: category ? category.name : null,
    category_slug: category ? category.slug : null,
  };
}

export const demoStore = {
  getBrands(): Brand[] {
    const { brands, products } = getState();
    return [...brands]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((b) => ({
        ...b,
        product_count: products.filter((p) => p.brand_id === b.id).length,
      }));
  },

  getCategories(): Category[] {
    const { categories, products } = getState();
    return [...categories]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({
        ...c,
        product_count: products.filter((p) => p.category_id === c.id).length,
      }));
  },

  listProducts(opts: { page: number; size: number; search: string; brand: string; category: string }) {
    const { products } = getState();
    const hydrated = products.map(hydrateProduct);
    const searchLower = opts.search.toLowerCase();
    const brandLower = opts.brand.toLowerCase();
    const categoryLower = opts.category.toLowerCase();

    const filtered = hydrated
      .filter((p) => {
        if (searchLower) {
          const hay = `${p.name} ${p.description} ${p.brand_name ?? ""} ${p.category_name ?? ""}`.toLowerCase();
          if (!hay.includes(searchLower)) return false;
        }
        if (brandLower) {
          const matchBrand =
            String(p.brand_id ?? "") === brandLower ||
            (p.brand_slug ?? "").toLowerCase() === brandLower ||
            (p.brand_name ?? "").toLowerCase() === brandLower;
          if (!matchBrand) return false;
        }
        if (categoryLower) {
          const matchCategory =
            String(p.category_id ?? "") === categoryLower ||
            (p.category_slug ?? "").toLowerCase() === categoryLower ||
            (p.category_name ?? "").toLowerCase() === categoryLower;
          if (!matchCategory) return false;
        }
        return true;
      })
      .sort((a, b) => b.id - a.id);

    const total = filtered.length;
    const offset = (opts.page - 1) * opts.size;
    return {
      page: opts.page,
      size: opts.size,
      total,
      totalPages: Math.max(1, Math.ceil(total / opts.size)),
      data: filtered.slice(offset, offset + opts.size),
    };
  },

  getProduct(id: number): Product | null {
    const found = getState().products.find((p) => p.id === id);
    return found ? hydrateProduct(found) : null;
  },

  createProduct(data: Omit<RawDemoProduct, "id">): Product {
    const state = getState();
    const raw: RawDemoProduct = { ...data, id: state.nextProductId++ };
    state.products.push(raw);
    return hydrateProduct(raw);
  },

  updateProduct(id: number, patch: Partial<Omit<RawDemoProduct, "id">>): Product | null {
    const state = getState();
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    state.products[idx] = { ...state.products[idx], ...patch };
    return hydrateProduct(state.products[idx]);
  },

  deleteProduct(id: number): boolean {
    const state = getState();
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    state.products.splice(idx, 1);
    return true;
  },

  createReviewOrder(input: {
    customer_name: string;
    customer_email?: string;
    customer_phone: string;
    delivery_address: string;
    notes?: string;
    items: { product_id: number; quantity: number }[];
  }): ReviewOrder | { error: string } {
    const state = getState();
    const resolvedItems: ReviewOrder["items"] = [];
    let total = 0;

    for (const reqItem of input.items) {
      const prod = state.products.find((p) => p.id === reqItem.product_id);
      if (!prod) {
        return { error: `Produto #${reqItem.product_id} não encontrado.` };
      }
      if (prod.stock < reqItem.quantity) {
        return {
          error: `Estoque insuficiente para "${prod.name}" (disponível: ${prod.stock}).`,
        };
      }
      const subtotal = Number((prod.price * reqItem.quantity).toFixed(2));
      total = Number((total + subtotal).toFixed(2));
      resolvedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        product_ncm: prod.ncm ?? "33049990",
        unit_price: prod.price,
        quantity: reqItem.quantity,
        subtotal,
      });
    }

    const id = state.nextOrderId++;
    const year = new Date().getFullYear();
    const order: ReviewOrder = {
      id,
      order_code: `RSB-${year}-${String(id).padStart(4, "0")}`,
      customer_name: input.customer_name,
      customer_email: input.customer_email ?? "",
      customer_phone: input.customer_phone,
      delivery_address: input.delivery_address,
      notes: input.notes ?? "",
      status: "PENDING_REVIEW",
      total_amount: total,
      approved_by: null,
      approved_at: null,
      created_at: new Date().toISOString(),
      items: resolvedItems,
      invoice: null,
    };

    state.reviewOrders.unshift(order);
    return order;
  },

  listReviewOrders(): ReviewOrder[] {
    return getState().reviewOrders;
  },

  approveReviewOrder(
    orderId: number,
    adminEmail: string
  ): { message: string; status: string; approved_by: string } | { error: string; status: number } {
    const state = getState();
    const order = state.reviewOrders.find((o) => o.id === orderId);
    if (!order) return { error: "Pedido não encontrado.", status: 404 };
    if (order.status !== "PENDING_REVIEW") {
      return { error: "Apenas pedidos em vistoria podem ser aprovados.", status: 400 };
    }
    for (const item of order.items) {
      const prod = state.products.find((p) => p.id === item.product_id);
      if (prod && prod.stock < item.quantity) {
        return { error: `Estoque insuficiente para "${prod.name}".`, status: 400 };
      }
    }
    for (const item of order.items) {
      const prod = state.products.find((p) => p.id === item.product_id);
      if (prod) prod.stock -= item.quantity;
    }
    order.status = "APPROVED";
    order.approved_by = adminEmail;
    order.approved_at = new Date().toISOString();
    return {
      message: "Pedido aprovado e estoque atualizado com sucesso!",
      status: "APPROVED",
      approved_by: adminEmail,
    };
  },

  cancelReviewOrder(
    orderId: number
  ): { message: string; status: string } | { error: string; status: number } {
    const order = getState().reviewOrders.find((o) => o.id === orderId);
    if (!order) return { error: "Pedido não encontrado.", status: 404 };
    order.status = "CANCELED";
    return { message: "Pedido cancelado com sucesso.", status: "CANCELED" };
  },

  issueInvoice(orderId: number, provider: string) {
    const state = getState();
    const order = state.reviewOrders.find((o) => o.id === orderId);
    if (!order) return { error: "Pedido não encontrado.", status: 404 as const };
    if (order.status !== "APPROVED") {
      return {
        error: "Aprove o pedido na vistoria antes de emitir a Nota Fiscal.",
        status: 400 as const,
      };
    }
    const inv = {
      id: state.nextInvoiceId++,
      order_id: orderId,
      provider,
      status: "SANDBOX_PREVIEW",
      invoice_number: `NF-${String(orderId).padStart(6, "0")}`,
      access_key: `3126120000000000010065001${String(orderId).padStart(9, "0")}1000000017`,
      danfe_url: null,
      xml_url: null,
      created_at: new Date().toISOString(),
    };
    order.invoice = inv;
    order.status = "INVOICED";
    return {
      message: "Prévia fiscal SEFAZ-MG gerada (modo sandbox).",
      invoice: inv,
    };
  },
};
