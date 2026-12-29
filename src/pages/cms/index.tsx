import { useState, useEffect, useCallback, FormEvent } from "react";
import Head from "next/head";
import axios from "axios";
import Header from "@/app/components/header";
import styles from "./cms.module.css";
import type { Brand, Category, Product, PaginatedResponse } from "@/types";
import {
  Plus,
  PencilSimple,
  Trash,
  X,
  Package,
  WarningCircle,
  CheckCircle,
  ArrowsClockwise,
} from "@phosphor-icons/react";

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

export default function ProductCMS() {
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

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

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

  return (
    <>
      <Head>
        <title>CMS de Produtos | Rise Sousa Beauty</title>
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
              <h1 className={styles.title}>CMS de Produtos</h1>
              <p className={styles.subtitle}>
                Gerencie produtos, marcas, categorias e estoque da Rise Sousa Beauty.
              </p>
            </div>

            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.refreshBtn}
                onClick={() => fetchProducts(page, search, brandFilter, categoryFilter)}
                title="Atualizar lista"
              >
                <ArrowsClockwise size={18} />
                Atualizar
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={openCreateModal}
                data-testid="cms-new-product-btn"
              >
                <Plus size={18} weight="bold" />
                Novo Produto
              </button>
            </div>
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

          <section className={styles.filterToolbar}>
            <select
              className={styles.filterSelect}
              value={brandFilter}
              onChange={(e) => {
                setBrandFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por marca"
            >
              <option value="">Todas as marcas</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name} ({b.product_count ?? 0})
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por categoria"
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name} ({c.product_count ?? 0})
                </option>
              ))}
            </select>

            {(brandFilter || categoryFilter || search) && (
              <button
                type="button"
                className={styles.refreshBtn}
                onClick={() => {
                  setBrandFilter("");
                  setCategoryFilter("");
                  setSearch("");
                  setPage(1);
                }}
              >
                Limpar filtros
              </button>
            )}
          </section>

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
