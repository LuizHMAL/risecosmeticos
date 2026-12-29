import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Head from "next/head";
import axios from "axios";
import Header from "@/app/components/header";
import Footer from "@/app/components/footer";
import { ProductCard } from "@/app/components";
import { useCart } from "@/context/CartContext";
import styles from "./detail.module.css";
import type { Product, PaginatedResponse } from "@/types";
import { ArrowLeft, ShoppingBag, CheckCircle, Package } from "@phosphor-icons/react";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export default function ProductDetailPage() {
    const router = useRouter();
    const { addItem } = useCart();
    const { id } = router.query;

    const [product, setProduct] = useState<Product | null>(null);
    const [related, setRelated] = useState<Product[]>([]);
    const [quantity, setQuantity] = useState<number>(1);
    const [loading, setLoading] = useState<boolean>(true);
    const [notFound, setNotFound] = useState<boolean>(false);
    const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

    useEffect(() => {
        if (!router.isReady || !id) return;

        let cancelled = false;

        async function loadProduct() {
            setLoading(true);
            setNotFound(false);
            setQuantity(1);
            setAddedFeedback(false);
            try {
                const res = await axios.get<Product>(`/api/products/${id}`);
                const loaded = res.data;
                if (!cancelled) {
                    setProduct(loaded);
                }

                const listRes = await axios.get<PaginatedResponse<Product>>("/api/products", {
                    params: {
                        page: 1,
                        size: 6,
                        brand: loaded.brand_slug || undefined,
                    },
                });
                if (!cancelled) {
                    setRelated(
                        listRes.data.data.filter((item) => item.id !== Number(id)).slice(0, 3)
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    if (axios.isAxiosError(err) && err.response?.status === 404) {
                        setNotFound(true);
                    }
                    setProduct(null);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadProduct();
        return () => {
            cancelled = true;
        };
    }, [router.isReady, id]);

    function handleAddToCart() {
        if (!product) return;
        addItem(
            {
                product_id: product.id,
                name: product.name,
                price: product.price,
                image:
                    product.image_url ||
                    "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
                brandName: product.brand_name,
            },
            quantity
        );
        setAddedFeedback(true);
        setTimeout(() => setAddedFeedback(false), 2500);
    }

    return (
        <>
            <Head>
                <title>
                    {product ? `${product.name} | Rise Sousa Beauty` : "Produto | Rise Sousa Beauty"}
                </title>
            </Head>

            <div className={styles.pageWrapper}>
                <Header />

                <main className={styles.container}>
                    <div className={styles.breadcrumb}>
                        <Link href="/">Início</Link>
                        <span>/</span>
                        <Link href="/products">Produtos</Link>
                        {product?.brand_name && product.brand_slug && (
                            <>
                                <span>/</span>
                                <Link href={`/products?brand=${encodeURIComponent(product.brand_slug)}`}>
                                    {product.brand_name}
                                </Link>
                            </>
                        )}
                        {product?.category_name && product.category_slug && (
                            <>
                                <span>/</span>
                                <Link
                                    href={`/products?category=${encodeURIComponent(product.category_slug)}`}
                                >
                                    {product.category_name}
                                </Link>
                            </>
                        )}
                        {product && (
                            <>
                                <span>/</span>
                                <span className={styles.currentCrumb}>{product.name}</span>
                            </>
                        )}
                    </div>

                    <Link href="/products" className={styles.backLink}>
                        <ArrowLeft size={18} />
                        Voltar para o catálogo
                    </Link>

                    {loading ? (
                        <div className={styles.stateBox}>Carregando detalhes do produto...</div>
                    ) : notFound || !product ? (
                        <div className={styles.stateBox}>
                            <Package size={44} />
                            <h2>Produto não encontrado</h2>
                            <p>O produto solicitado pode ter sido removido do catálogo.</p>
                            <Link href="/products" className={styles.primaryBtn}>
                                Ver catálogo completo
                            </Link>
                        </div>
                    ) : (
                        <>
                            <section className={styles.detailGrid}>
                                <div className={styles.imagePanel}>
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className={styles.productImage}
                                        />
                                    ) : (
                                        <div className={styles.imageFallback}>
                                            {product.name.slice(0, 2).toUpperCase()}
                                        </div>
                                    )}
                                </div>

                                <div className={styles.infoPanel}>
                                    <div className={styles.tagsRow}>
                                        {product.brand_name && product.brand_slug && (
                                            <Link
                                                href={`/products?brand=${encodeURIComponent(product.brand_slug)}`}
                                                className={styles.brandPill}
                                            >
                                                {product.brand_name}
                                            </Link>
                                        )}
                                        {product.category_name && product.category_slug && (
                                            <Link
                                                href={`/products?category=${encodeURIComponent(product.category_slug)}`}
                                                className={styles.categoryPill}
                                            >
                                                {product.category_name}
                                            </Link>
                                        )}
                                        <span className={styles.skuBadge}>Código #{product.id}</span>
                                    </div>

                                    <h1 className={styles.title}>{product.name}</h1>

                                    <div className={styles.priceBlock}>
                                        <span className={styles.price}>
                                            {currencyFormatter.format(product.price)}
                                        </span>
                                        <span
                                            className={`${styles.stockTag} ${
                                                product.stock > 0
                                                    ? styles.stockAvailable
                                                    : styles.stockOut
                                            }`}
                                        >
                                            {product.stock > 0
                                                ? `${product.stock} unidades em estoque`
                                                : "Produto esgotado"}
                                        </span>
                                    </div>

                                    <p className={styles.description}>
                                        {product.description || "Sem descrição cadastrada para este produto."}
                                    </p>

                                    <div className={styles.buyControls}>
                                        <div className={styles.qtyControl}>
                                            <button
                                                type="button"
                                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                                disabled={product.stock === 0 || quantity <= 1}
                                                aria-label="Diminuir quantidade"
                                            >
                                                −
                                            </button>
                                            <span>{quantity}</span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setQuantity((q) =>
                                                        Math.min(Math.max(1, product.stock), q + 1)
                                                    )
                                                }
                                                disabled={product.stock === 0 || quantity >= product.stock}
                                                aria-label="Aumentar quantidade"
                                            >
                                                +
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            className={styles.primaryBtn}
                                            disabled={product.stock === 0}
                                            onClick={handleAddToCart}
                                        >
                                            <ShoppingBag size={20} weight="bold" />
                                            {product.stock === 0
                                                ? "Indisponível"
                                                : "Adicionar ao Carrinho"}
                                        </button>
                                    </div>

                                    {addedFeedback && (
                                        <div className={styles.feedbackToast}>
                                            <CheckCircle size={18} weight="fill" />
                                            <span>
                                                {quantity}x {product.name} adicionado ao carrinho!
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </section>

                            {related.length > 0 && (
                                <section className={styles.relatedSection}>
                                    <h2 className={styles.relatedTitle}>
                                        {product.brand_name
                                            ? `Mais produtos ${product.brand_name}`
                                            : "Você também pode gostar"}
                                    </h2>
                                    <div className={styles.relatedGrid}>
                                        {related.map((item) => (
                                            <ProductCard
                                                key={item.id}
                                                id={item.id}
                                                name={item.name}
                                                price={item.price}
                                                brandName={item.brand_name}
                                                brandSlug={item.brand_slug}
                                                categoryName={item.category_name}
                                                categorySlug={item.category_slug}
                                                image={
                                                    item.image_url ||
                                                    "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80"
                                                }
                                            />
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    )}
                </main>

                <Footer />
            </div>
        </>
    );
}
