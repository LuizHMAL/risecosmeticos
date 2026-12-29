import { useState, useEffect, useCallback, FormEvent } from "react";
import type { GetServerSideProps } from "next";
import Head from "next/head";
import axios from "axios";
import Header from "@/app/components/header";
import { FilterPopup } from "@/app/components";
import styles from "./cms.module.css";
import type { Brand, Category, Product, PaginatedResponse, ReviewOrder } from "@/types";
import {
  Plus,
  PencilSimple,
  Trash,
  X,
  Package,
  WarningCircle,
  CheckCircle,
  ArrowsClockwise,
  Receipt,
  WhatsappLogo,
  Check,
  Prohibit,
  FileText,
} from "@phosphor-icons/react";
import { getRequestSession, isAdminProtectionEnforced } from "@/lib/adminGuard";

const PAGE_SIZE = 10;

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

type ProductFormState = {
  name: string;
  description: string;
  price: string;
  stock: string;
  image_url: string;
  brand_id: string;
  category_id: string;
};

const EMPTY_FORM: ProductFormState = {
  name: "",
  description: "",
  price: "",
  stock: "0",
  image_url: "",
  brand_id: "",
  category_id: "",
};

type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  if (isAdminProtectionEnforced()) {
    const session = await getRequestSession(
      ctx.req as Parameters<typeof getRequestSession>[0]
    );
    const adminEmails = (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const role = (session?.user as { role?: string } | undefined)?.role;
    const isAdmin =
      Boolean(session?.user) &&
      (role === "admin" ||
        adminEmails.includes((session?.user?.email ?? "").toLowerCase()));

    if (!isAdmin) {
      return {
        redirect: {
          destination: "/login?next=/equipe-rsbeaty",
          permanent: false,
        },
      };
    }
  }

  return { props: {} };
};

export default function ProductCMS() {
  const [activeTab, setActiveTab] = useState<"products" | "orders">("products");
  const [orders, setOrders] = useState<ReviewOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderActionId, setOrderActionId] = useState<number | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<ToastState>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const fetchMetadata = useCallback(async () => {
    try {
      const [brandsRes, categoriesRes] = await Promise.all([
        axios.get<Brand[]>("/api/brands"),
        axios.get<Category[]>("/api/categories"),
      ]);
      setBrands(brandsRes.data);
      setCategories(categoriesRes.data);
    } catch (err) {
      console.error("Erro ao carregar marcas e categorias:", err);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await axios.get<ReviewOrder[]>("/api/orders/review");
      setOrders(res.data);
    } catch (err) {
      console.error("Erro ao carregar pedidos:", err);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchMetadata();
    fetchOrders();
  }, [fetchMetadata, fetchOrders]);

  async function handleApproveOrder(order: ReviewOrder) {
    setOrderActionId(order.id);
    try {
      await axios.post(`/api/orders/${order.id}/approve`);
      showToast(
        "success",
        `Pedido #${order.order_code} aprovado e estoque atualizado!`
      );
      await Promise.all([
        fetchOrders(),
        fetchProducts(page, search, brandFilter, categoryFilter),
      ]);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : "Erro ao aprovar pedido.";
      showToast("error", msg);
    } finally {
      setOrderActionId(null);
    }
  }

  async function handleCancelOrder(order: ReviewOrder) {
    setOrderActionId(order.id);
    try {
      await axios.post(`/api/orders/${order.id}/cancel`);
      showToast("success", `Pedido #${order.order_code} cancelado.`);
      await fetchOrders();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : "Erro ao cancelar pedido.";
      showToast("error", msg);
    } finally {
      setOrderActionId(null);
    }
  }

  async function handleIssueInvoice(order: ReviewOrder) {
    setOrderActionId(order.id);
    try {
      const res = await axios.post<{ message: string }>(
        `/api/orders/${order.id}/invoice`
      );
      showToast("success", res.data.message);
      await fetchOrders();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : "Erro ao gerar Nota Fiscal.";
      showToast("error", msg);
    } finally {
      setOrderActionId(null);
    }
  }

  const fetchProducts = useCallback(
    async (currentPage: number, query: string, brand: string, category: string) => {
      setLoading(true);
      try {
        const response = await axios.get<PaginatedResponse<Product>>("/api/products", {
          params: {
            page: currentPage,
            size: PAGE_SIZE,
            search: query.trim() || undefined,
            brand: brand || undefined,
            category: category || undefined,
          },
        });
        setProducts(response.data.data);
        setTotal(response.data.total);
        setTotalPages(response.data.totalPages);
      } catch (err) {
        console.error("Erro ao carregar produtos no CMS:", err);
        showToast("error", "Erro ao carregar produtos. Verifique o banco de dados.");
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(page, search, brandFilter, categoryFilter);
    }, 180);
    return () => clearTimeout(timer);
  }, [page, search, brandFilter, categoryFilter, fetchProducts]);

  function openCreateModal() {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      brand_id: brands[0] ? String(brands[0].id) : "",
      category_id: categories[0] ? String(categories[0].id) : "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url ?? "",
      brand_id: product.brand_id ? String(product.brand_id) : "",
      category_id: product.category_id ? String(product.category_id) : "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditingProduct(null);
    setFormError(null);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = form.name.trim();
    const parsedPrice = Number(form.price.replace(",", "."));
    const parsedStock = Number(form.stock);

    if (!trimmedName) {
      setFormError("O nome do produto é obrigatório.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError("Informe um preço válido (maior ou igual a 0).");
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError("O estoque deve ser um número inteiro maior ou igual a 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description.trim(),
        price: parsedPrice,
        stock: parsedStock,
        image_url: form.image_url.trim(),
        brand_id: form.brand_id ? Number(form.brand_id) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
      };

      if (editingProduct) {
        await axios.put(`/api/products/${editingProduct.id}`, payload);
        showToast("success", `Produto "${trimmedName}" atualizado com sucesso!`);
      } else {
        await axios.post("/api/products", payload);
        showToast("success", `Produto "${trimmedName}" cadastrado com sucesso!`);
      }

      setModalOpen(false);
      setEditingProduct(null);
      await Promise.all([
        fetchProducts(page, search, brandFilter, categoryFilter),
        fetchMetadata(),
      ]);
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : "Erro ao salvar produto.";
      setFormError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(`/api/products/${deleteTarget.id}`);
      showToast("success", `Produto "${deleteTarget.name}" removido com sucesso!`);
      setDeleteTarget(null);
      const nextPage = products.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await Promise.all([
        fetchProducts(nextPage, search, brandFilter, categoryFilter),
        fetchMetadata(),
      ]);
    } catch (err) {
      console.error("Erro ao deletar produto:", err);
      showToast("error", "Não foi possível remover o produto.");
    } finally {
      setDeleting(false);
    }
  }

  const totalStockUnits = products.reduce((acc, p) => acc + p.stock, 0);
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const inventoryValue = products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === "PENDING_REVIEW").length;

  return (
    <>
      <Head>
        <title>Painel da Equipe | Rise Sousa Beauty</title>
      </Head>

      <div className={styles.page}>
        <Header
          searchQuery={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
        />

        <main className={styles.container}>
          <div className={styles.headerRow}>
            <div>
              <h1 className={styles.title}>Painel Equipe Rise Sousa Beauty</h1>
              <p className={styles.subtitle}>
                Gerencie produtos, faça vistoria de pedidos do WhatsApp e emita notas fiscais.
              </p>
            </div>

            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.refreshBtn}
                onClick={() => {
                  fetchProducts(page, search, brandFilter, categoryFilter);
                  fetchOrders();
                }}
                title="Atualizar dados"
              >
                <ArrowsClockwise size={18} />
                Atualizar
              </button>
              {activeTab === "products" && (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={openCreateModal}
                  data-testid="cms-new-product-btn"
                >
                  <Plus size={18} weight="bold" />
                  Novo Produto
                </button>
              )}
            </div>
          </div>

          <div className={styles.tabsRow}>
            <button
              type="button"
              className={`${styles.tabBtn} ${
                activeTab === "products" ? styles.tabBtnActive : ""
              }`}
              onClick={() => setActiveTab("products")}
            >
              <Package size={18} weight="bold" />
              Produtos ({total})
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${
                activeTab === "orders" ? styles.tabBtnActive : ""
              }`}
              onClick={() => {
                setActiveTab("orders");
                fetchOrders();
              }}
              data-testid="cms-orders-tab"
            >
              <Receipt size={18} weight="bold" />
              Pedidos &amp; Vistoria ({orders.length})
              {pendingOrdersCount > 0 && (
                <span className={styles.pendingPill}>{pendingOrdersCount}</span>
              )}
            </button>
          </div>

          {toast && (
            <div
              className={`${styles.toast} ${
                toast.type === "success" ? styles.toastSuccess : styles.toastError
              }`}
              role="status"
            >
              {toast.type === "success" ? (
                <CheckCircle size={20} weight="fill" />
              ) : (
                <WarningCircle size={20} weight="fill" />
              )}
              <span>{toast.message}</span>
              <button
                type="button"
                className={styles.toastClose}
                onClick={() => setToast(null)}
                aria-label="Fechar aviso"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activeTab === "orders" ? (
            <section className={styles.ordersSection}>
              {loadingOrders ? (
                <div className={styles.emptyState}>Carregando pedidos...</div>
              ) : orders.length === 0 ? (
                <div className={styles.emptyState}>
                  <Receipt size={44} className={styles.emptyIcon} />
                  <p>Nenhum pedido recebido pelo carrinho ainda.</p>
                </div>
              ) : (
                <div className={styles.ordersList}>
                  {orders.map((order) => {
                    const cleanPhone = order.customer_phone.replace(/\D/g, "");
                    const waLink = `https://wa.me/${
                      cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`
                    }`;
                    const busy = orderActionId === order.id;

                    return (
                      <article key={order.id} className={styles.orderCard}>
                        <div className={styles.orderTop}>
                          <div>
                            <div className={styles.orderCodeRow}>
                              <strong>#{order.order_code}</strong>
                              <span
                                className={`${styles.orderStatus} ${
                                  order.status === "PENDING_REVIEW"
                                    ? styles.statusPending
                                    : order.status === "APPROVED"
                                      ? styles.statusApproved
                                      : order.status === "INVOICED"
                                        ? styles.statusInvoiced
                                        : styles.statusCanceled
                                }`}
                              >
                                {order.status === "PENDING_REVIEW"
                                  ? "Aguardando Vistoria"
                                  : order.status === "APPROVED"
                                    ? "Aprovado"
                                    : order.status === "INVOICED"
                                      ? "NF Emitida"
                                      : "Cancelado"}
                              </span>
                            </div>
                            <div className={styles.orderMeta}>
                              <span>
                                <strong>Cliente:</strong> {order.customer_name}
                              </span>
                              <span>
                                <strong>WhatsApp:</strong> {order.customer_phone}
                              </span>
                              <span>
                                <strong>Entrega:</strong> {order.delivery_address}
                              </span>
                            </div>
                            {order.notes && (
                              <div className={styles.orderNotes}>
                                Obs: {order.notes}
                              </div>
                            )}
                          </div>

                          <div className={styles.orderTotalBlock}>
                            <span>Total validado</span>
                            <strong>{currencyFormatter.format(order.total_amount)}</strong>
                          </div>
                        </div>

                        <ul className={styles.orderItems}>
                          {order.items.map((it, idx) => (
                            <li key={idx}>
                              <span>
                                {it.quantity}x {it.product_name}{" "}
                                <small>(NCM {it.product_ncm})</small>
                              </span>
                              <strong>{currencyFormatter.format(it.subtotal)}</strong>
                            </li>
                          ))}
                        </ul>

                        {order.invoice && (
                          <div className={styles.invoiceBanner}>
                            <FileText size={18} weight="bold" />
                            <span>
                              {order.invoice.invoice_number} ({order.invoice.provider} •{" "}
                              {order.invoice.status}) — Chave:{" "}
                              <code>{order.invoice.access_key}</code>
                            </span>
                          </div>
                        )}

                        <div className={styles.orderActions}>
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.waContactBtn}
                          >
                            <WhatsappLogo size={16} weight="fill" />
                            Conversar no WhatsApp
                          </a>

                          {order.status === "PENDING_REVIEW" && (
                            <>
                              <button
                                type="button"
                                className={styles.approveBtn}
                                disabled={busy}
                                onClick={() => handleApproveOrder(order)}
                              >
                                <Check size={16} weight="bold" />
                                {busy ? "Processando..." : "Aprovar & Baixar Estoque"}
                              </button>
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                disabled={busy}
                                onClick={() => handleCancelOrder(order)}
                              >
                                <Prohibit size={16} weight="bold" />
                                Cancelar
                              </button>
                            </>
                          )}

                          {order.status === "APPROVED" && (
                            <button
                              type="button"
                              className={styles.primaryBtn}
                              disabled={busy}
                              onClick={() => handleIssueInvoice(order)}
                            >
                              <FileText size={16} weight="bold" />
                              {busy ? "Emitindo..." : "Emitir Nota Fiscal (SEFAZ-MG)"}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
          <>
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Total de Produtos</span>
              <strong className={styles.statValue}>{total}</strong>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Marcas Ativas</span>
              <strong className={styles.statValue}>{brands.length}</strong>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Unidades (página)</span>
              <strong className={styles.statValue}>{totalStockUnits}</strong>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Sem Estoque (página)</span>
              <strong
                className={`${styles.statValue} ${
                  outOfStockCount > 0 ? styles.statDanger : ""
                }`}
              >
                {outOfStockCount}
              </strong>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Valor em Estoque</span>
              <strong className={styles.statValue}>
                {currencyFormatter.format(inventoryValue)}
              </strong>
            </div>
          </section>

          <FilterPopup
            brands={brands}
            categories={categories}
            selectedBrand={brandFilter}
            selectedCategory={categoryFilter}
            searchQuery={search}
            onApply={({ brand, category }) => {
              setBrandFilter(brand);
              setCategoryFilter(category);
              setPage(1);
            }}
            onClearSearch={() => {
              setSearch("");
              setPage(1);
            }}
          />

          <section className={styles.tableCard}>
            {loading ? (
              <div className={styles.emptyState}>Carregando produtos...</div>
            ) : products.length === 0 ? (
              <div className={styles.emptyState}>
                <Package size={44} className={styles.emptyIcon} />
                <p>Nenhum produto encontrado com os filtros atuais.</p>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={openCreateModal}
                >
                  <Plus size={18} weight="bold" />
                  Cadastrar Produto
                </button>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th>Marca</th>
                      <th>Categoria</th>
                      <th>Preço</th>
                      <th>Estoque</th>
                      <th className={styles.actionsCol}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className={styles.productCell}>
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className={styles.thumb}
                              />
                            ) : (
                              <div className={styles.thumbFallback}>
                                {product.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className={styles.productName}>
                                {product.name}
                                <span className={styles.productId}>#{product.id}</span>
                              </div>
                              <div className={styles.productDesc}>
                                {product.description || "Sem descrição"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={styles.brandBadge}>
                            {product.brand_name || "Sem marca"}
                          </span>
                        </td>
                        <td>
                          <span className={styles.categoryBadge}>
                            {product.category_name || "Sem categoria"}
                          </span>
                        </td>
                        <td className={styles.priceCell}>
                          {currencyFormatter.format(product.price)}
                        </td>
                        <td>
                          <span
                            className={`${styles.stockPill} ${
                              product.stock === 0
                                ? styles.stockOut
                                : product.stock <= 5
                                  ? styles.stockLow
                                  : styles.stockOk
                            }`}
                          >
                            {product.stock === 0
                              ? "Esgotado"
                              : `${product.stock} un.`}
                          </span>
                        </td>
                        <td className={styles.actionsCol}>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={styles.editBtn}
                              onClick={() => openEditModal(product)}
                              title="Editar produto"
                            >
                              <PencilSimple size={16} weight="bold" />
                              Editar
                            </button>
                            <button
                              type="button"
                              className={styles.deleteBtn}
                              onClick={() => setDeleteTarget(product)}
                              title="Remover produto"
                            >
                              <Trash size={16} weight="bold" />
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className={styles.pagination}>
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </button>
                <span className={styles.pageInfo}>
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Próxima
                </button>
              </div>
            )}
          </section>
          </>
          )}
        </main>

        {modalOpen && (
          <div className={styles.modalOverlay} onClick={closeModal}>
            <div
              className={styles.modal}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cms-modal-title"
            >
              <div className={styles.modalHeader}>
                <h2 id="cms-modal-title">
                  {editingProduct ? "Editar Produto" : "Novo Produto"}
                </h2>
                <button
                  type="button"
                  className={styles.iconCloseBtn}
                  onClick={closeModal}
                  aria-label="Fechar modal"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className={styles.form}>
                {formError && <div className={styles.formError}>{formError}</div>}

                <label className={styles.field}>
                  <span>Nome do Produto *</span>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Natura Kaiak Clássico 100ml"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>

                <div className={styles.fieldRow}>
                  <label className={styles.field}>
                    <span>Marca</span>
                    <select
                      value={form.brand_id}
                      onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                    >
                      <option value="">Selecione uma marca</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={styles.field}>
                    <span>Categoria</span>
                    <select
                      value={form.category_id}
                      onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    >
                      <option value="">Selecione uma categoria</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className={styles.field}>
                  <span>Descrição</span>
                  <textarea
                    rows={3}
                    placeholder="Descrição curta exibida no catálogo..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </label>

                <div className={styles.fieldRow}>
                  <label className={styles.field}>
                    <span>Preço (R$) *</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="79.90"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </label>

                  <label className={styles.field}>
                    <span>Estoque *</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      required
                      placeholder="25"
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    />
                  </label>
                </div>

                <label className={styles.field}>
                  <span>URL da Imagem</span>
                  <input
                    type="url"
                    placeholder="https://exemplo.com/imagem.jpg"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                  />
                </label>

                {form.image_url.trim() && (
                  <div className={styles.previewBox}>
                    <img
                      src={form.image_url.trim()}
                      alt="Pré-visualização"
                      className={styles.previewImg}
                    />
                  </div>
                )}

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={saving}
                  >
                    {saving
                      ? "Salvando..."
                      : editingProduct
                        ? "Salvar Alterações"
                        : "Cadastrar Produto"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {deleteTarget && (
          <div
            className={styles.modalOverlay}
            onClick={() => !deleting && setDeleteTarget(null)}
          >
            <div
              className={styles.confirmModal}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <h3>Excluir produto?</h3>
              <p>
                Tem certeza que deseja excluir{" "}
                <strong>{deleteTarget.name}</strong>? Esta ação não pode ser
                desfeita.
              </p>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                >
                  {deleting ? "Excluindo..." : "Sim, excluir"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
