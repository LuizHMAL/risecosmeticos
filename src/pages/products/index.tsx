import { ProductCard } from "@/app/components";
import Header from "@/app/components/header";
import Footer from "@/app/components/footer";
import styles from "./home.module.css";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import Link from "next/link";
import Head from "next/head";
import type { Brand, Category, Product as ApiProduct, PaginatedResponse } from "@/types";

export type Product = {
    id: number;
    name: string;
    description?: string;
    price?: number;
    oldPrice?: number;
    stock?: number;
    badge?: string;
    brandName?: string | null;
    brandSlug?: string | null;
    categoryName?: string | null;
    categorySlug?: string | null;
    image: string;
};

const api = axios.create({
    baseURL: "/api",
});

export const fallbackProducts: Product[] = [
    {
        id: 1,
        name: "Base Líquida HD",
        price: 89.90,
        oldPrice: 119.90,
        badge: "Bestseller",
        brandName: "Rise Sousa Beauty",
        brandSlug: "rise-sousa-beauty",
        categoryName: "Maquiagem",
        categorySlug: "maquiagem",
        image: "https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=600&auto=format&fit=crop&q=80"
    },
    {
        id: 2,
        name: "Paleta de Sombras Nude",
        price: 149.90,
        badge: "Novo",
        brandName: "Rise Sousa Beauty",
        brandSlug: "rise-sousa-beauty",
        categoryName: "Maquiagem",
        categorySlug: "maquiagem",
        image: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=600&auto=format&fit=crop&q=80"
    },
    {
        id: 3,
        name: "Batom Matte Longa Duração",
        price: 39.90,
        oldPrice: 49.90,
        badge: "Promoção",
        brandName: "Rise Sousa Beauty",
        brandSlug: "rise-sousa-beauty",
        categoryName: "Maquiagem",
        categorySlug: "maquiagem",
        image: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600&auto=format&fit=crop&q=80"
    },
];

interface ProductsSectionProps {
    standalone?: boolean;
    searchQuery?: string;
    brandFilter?: string;
    categoryFilter?: string;
    brands?: Brand[];
    categories?: Category[];
    onFilterChange?: (next: { search?: string; brand?: string; category?: string }) => void;
}

export function ProductsSection({
    standalone = false,
    searchQuery = "",
    brandFilter = "",
    categoryFilter = "",
    brands = [],
    categories = [],
    onFilterChange,
}: ProductsSectionProps) {
    const [products, setProducts] = useState<Product[]>(standalone ? [] : fallbackProducts);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [page, setPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [total, setTotal] = useState<number>(0);

    const pageSize = standalone ? 9 : 6;

    useEffect(() => {
        setPage(1);
    }, [searchQuery, brandFilter, categoryFilter]);

    const fetchProducts = useCallback(
        async (currentPage: number, query: string, brand: string, category: string) => {
            setIsLoading(true);
            try {
                const response = await api.get<PaginatedResponse<ApiProduct>>("/products", {
                    params: {
                        page: currentPage,
                        size: pageSize,
                        search: query.trim() || undefined,
                        brand: brand || undefined,
                        category: category || undefined,
                    },
                });

                if (response.data && Array.isArray(response.data.data)) {
                    const mapped: Product[] = response.data.data.map((p, idx) => {
                        const fallback = fallbackProducts[idx % fallbackProducts.length];
                        return {
                            id: p.id,
                            name: p.name,
                            description: p.description,
                            price: p.price ?? fallback.price,
                            stock: p.stock,
                            brandName: p.brand_name,
                            brandSlug: p.brand_slug,
                            categoryName: p.category_name,
                            categorySlug: p.category_slug,
                            image: p.image_url || fallback.image,
                        };
                    });

                    const hasActiveFilter = Boolean(query.trim() || brand || category);
                    if (mapped.length > 0 || standalone || hasActiveFilter) {
                        setProducts(mapped);
                        setTotal(response.data.total ?? mapped.length);
                        setTotalPages(response.data.totalPages ?? 1);
                    } else {
                        setProducts(fallbackProducts);
                        setTotal(fallbackProducts.length);
                        setTotalPages(1);
                    }
                }
            } catch (error) {
                console.warn("API offline ou inacessível no momento, exibindo produtos de demonstração.");
                if (!standalone) {
                    setProducts(fallbackProducts);
                }
            } finally {
                setIsLoading(false);
            }
        },
        [pageSize, standalone]
    );

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchProducts(page, searchQuery, brandFilter, categoryFilter);
        }, 160);
        return () => clearTimeout(timer);
    }, [page, searchQuery, brandFilter, categoryFilter, fetchProducts]);

    const activeBrandObj = brands.find((b) => b.slug === brandFilter);
    const activeCategoryObj = categories.find((c) => c.slug === categoryFilter);
    const hasFilters = Boolean(searchQuery.trim() || brandFilter || categoryFilter);

    const headingTitle = (() => {
        if (!standalone) return "Produtos em Destaque";
        if (searchQuery.trim()) return `Resultados para "${searchQuery.trim()}"`;
        if (activeBrandObj && activeCategoryObj) {
            return `${activeBrandObj.name} • ${activeCategoryObj.name}`;
        }
        if (activeBrandObj) return `Linha ${activeBrandObj.name}`;
        if (activeCategoryObj) return activeCategoryObj.name;
        return "Catálogo de Produtos";
    })();

    return (
        <section id="destaques" className={styles.section}>
            <div className={styles.container}>
                {/* Cabeçalho da Seção */}
                <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>{headingTitle}</h2>
                    <p className={styles.sectionSubtitle}>
                        {standalone
                            ? `${total} ${total === 1 ? "produto encontrado" : "produtos encontrados"}`
                            : "Descubra nossa seleção especial das linhas Natura, DeMillus e Rise Sousa Beauty"}
                    </p>
                </div>

                {/* Filtros por Marca e Categoria no catálogo */}
                {standalone && onFilterChange && (
                    <div className={styles.filtersContainer}>
                        <div className={styles.filterGroup}>
                            <span className={styles.filterGroupLabel}>Marcas:</span>
                            <button
                                type="button"
                                className={`${styles.filterChip} ${
                                    !brandFilter ? styles.filterChipActive : ""
                                }`}
                                onClick={() => onFilterChange({ brand: "" })}
                            >
                                Todas
                            </button>
                            {brands.map((b) => (
                                <button
                                    key={b.id}
                                    type="button"
                                    className={`${styles.filterChip} ${
                                        brandFilter === b.slug ? styles.filterChipActive : ""
                                    }`}
                                    onClick={() => onFilterChange({ brand: b.slug })}
                                >
                                    {b.name}
                                    {typeof b.product_count === "number" && (
                                        <span className={styles.chipCount}>{b.product_count}</span>
                                    )}
                                </button>
                            ))}
                        </div>

                        <div className={styles.filterGroup}>
                            <span className={styles.filterGroupLabel}>Categorias:</span>
                            <button
                                type="button"
                                className={`${styles.filterChip} ${
                                    !categoryFilter ? styles.filterChipActive : ""
                                }`}
                                onClick={() => onFilterChange({ category: "" })}
                            >
                                Todas
                            </button>
                            {categories.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    className={`${styles.filterChip} ${
                                        categoryFilter === c.slug ? styles.filterChipActive : ""
                                    }`}
                                    onClick={() => onFilterChange({ category: c.slug })}
                                >
                                    {c.name}
                                </button>
                            ))}
                            {hasFilters && (
                                <button
                                    type="button"
                                    className={styles.clearFilterBtn}
                                    onClick={() =>
                                        onFilterChange({ search: "", brand: "", category: "" })
                                    }
                                >
                                    Limpar filtros
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Grid de Cards */}
                {isLoading ? (
                    <div className={styles.statusMessage}>Carregando produtos...</div>
                ) : products.length === 0 ? (
                    <div className={styles.statusMessage}>
                        <p>Nenhum produto encontrado com os filtros selecionados.</p>
                        {onFilterChange && (
                            <button
                                type="button"
                                className={styles.viewAllBtn}
                                onClick={() =>
                                    onFilterChange({ search: "", brand: "", category: "" })
                                }
                            >
                                Ver todos os produtos
                            </button>
                        )}
                    </div>
                ) : (
                    <div className={styles.productGrid}>
                        {products.map((p) => (
                            <ProductCard
                                key={p.id}
                                id={p.id}
                                name={p.name}
                                price={p.price}
                                oldPrice={p.oldPrice}
                                badge={p.badge}
                                brandName={p.brandName}
                                brandSlug={p.brandSlug}
                                categoryName={p.categoryName}
                                categorySlug={p.categorySlug}
                                image={p.image}
                            />
                        ))}
                    </div>
                )}

                {/* Paginação no catálogo ou botão Ver Todos na Home */}
                {standalone ? (
                    totalPages > 1 && (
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
                    )
                ) : (
                    <div className={styles.actionWrapper}>
                        <Link href="/products" className={styles.viewAllBtn}>
                            Ver Todos os Produtos
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}

export default function ProductsPage() {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [brand, setBrand] = useState("");
    const [category, setCategory] = useState("");
    const [brands, setBrands] = useState<Brand[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        Promise.all([
            api.get<Brand[]>("/brands"),
            api.get<Category[]>("/categories"),
        ])
            .then(([bRes, cRes]) => {
                setBrands(bRes.data);
                setCategories(cRes.data);
            })
            .catch((err) => console.error("Erro ao carregar marcas/categorias:", err));
    }, []);

    useEffect(() => {
        if (!router.isReady) return;
        setSearch(typeof router.query.search === "string" ? router.query.search : "");
        setBrand(typeof router.query.brand === "string" ? router.query.brand : "");
        setCategory(typeof router.query.category === "string" ? router.query.category : "");
    }, [router.isReady, router.query.search, router.query.brand, router.query.category]);

    const updateFilters = (next: { search?: string; brand?: string; category?: string }) => {
        const nextSearch = next.search !== undefined ? next.search : search;
        const nextBrand = next.brand !== undefined ? next.brand : brand;
        const nextCategory = next.category !== undefined ? next.category : category;

        setSearch(nextSearch);
        setBrand(nextBrand);
        setCategory(nextCategory);

        const query: Record<string, string> = {};
        if (nextSearch.trim()) query.search = nextSearch;
        if (nextBrand) query.brand = nextBrand;
        if (nextCategory) query.category = nextCategory;

        router.replace(
            { pathname: "/products", query },
            undefined,
            { shallow: true }
        );
    };

    return (
        <>
            <Head>
                <title>Produtos | Rise Sousa Beauty</title>
            </Head>
            <div className={styles.pageWrapper}>
                <Header
                    searchQuery={search}
                    onSearchChange={(val) => updateFilters({ search: val })}
                />
                <main className={styles.mainContent}>
                    <ProductsSection
                        standalone
                        searchQuery={search}
                        brandFilter={brand}
                        categoryFilter={category}
                        brands={brands}
                        categories={categories}
                        onFilterChange={updateFilters}
                    />
                </main>
                <Footer />
            </div>
        </>
    );
}
