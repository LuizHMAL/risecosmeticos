import { useState } from "react";
import { useRouter } from "next/router";
import styles from "./productCard.module.css";
import { Heart, ShoppingBag } from "@phosphor-icons/react";
import { useCart } from "@/context/CartContext";

export type ProductCardProps = {
    id?: number;
    name: string;
    price?: number;
    oldPrice?: number;
    badge?: string;
    brandName?: string | null;
    brandSlug?: string | null;
    categoryName?: string | null;
    categorySlug?: string | null;
    image: string;
    onAddToCart?: (id?: number) => void;
    onFavorite?: (id?: number) => void;
};

export function ProductCard({
    id,
    name,
    price = 89.90,
    oldPrice,
    badge,
    brandName,
    brandSlug,
    categoryName,
    categorySlug,
    image,
    onAddToCart,
    onFavorite,
}: ProductCardProps) {
    const router = useRouter();
    const { addItem } = useCart();
    const [isFavorite, setIsFavorite] = useState(false);

    const handleCardClick = () => {
        if (id) {
            router.push(`/products/${id}`);
        }
    };

    const handleFavoriteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsFavorite(!isFavorite);
        if (onFavorite) onFavorite(id);
    };

    const handleAddClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onAddToCart) {
            onAddToCart(id);
        } else if (id) {
            addItem(
                {
                    product_id: id,
                    name,
                    price,
                    image,
                    brandName,
                },
                1
            );
        }
    };

    const handleBrandClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (brandSlug) {
            router.push(`/products?brand=${encodeURIComponent(brandSlug)}`);
        }
    };

    const handleCategoryClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (categorySlug) {
            router.push(`/products?category=${encodeURIComponent(categorySlug)}`);
        }
    };

    const formatPrice = (val: number) => {
        return val.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
        });
    };

    const displayBadge = brandName || badge;
    const badgeKey = displayBadge ? displayBadge.toLowerCase().replace(/\s+/g, "_") : "";

    return (
        <div
            className={styles.productCard}
            onClick={handleCardClick}
            role={id ? "button" : undefined}
            tabIndex={id ? 0 : undefined}
            onKeyDown={(e) => {
                if (id && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    handleCardClick();
                }
            }}
            style={id ? { cursor: "pointer" } : undefined}
        >
            {/* Área da imagem com Badge de Marca e Favorito */}
            <div className={styles.imageWrapper}>
                <img src={image} alt={name} className={styles.image} />

                {displayBadge && (
                    <span className={`${styles.badge} ${styles[`badge_${badgeKey}`] || ""}`}>
                        {displayBadge}
                    </span>
                )}

                <button
                    className={`${styles.favoriteBtn} ${isFavorite ? styles.favorited : ""}`}
                    onClick={handleFavoriteClick}
                    aria-label="Adicionar aos favoritos"
                    type="button"
                >
                    <Heart
                        size={16}
                        weight={isFavorite ? "fill" : "regular"}
                        color={isFavorite ? "#ef4444" : "#4b5563"}
                    />
                </button>
            </div>

            {/* Corpo do card */}
            <div className={styles.content}>
                <div>
                    {(brandName || categoryName) && (
                        <div className={styles.metaRow}>
                            {brandName && (
                                <button
                                    type="button"
                                    className={styles.brandTag}
                                    onClick={handleBrandClick}
                                >
                                    {brandName}
                                </button>
                            )}
                            {categoryName && (
                                <button
                                    type="button"
                                    className={styles.categoryTag}
                                    onClick={handleCategoryClick}
                                >
                                    {categoryName}
                                </button>
                            )}
                        </div>
                    )}

                    <h3 className={styles.title} title={name}>
                        {name}
                    </h3>
                </div>

                <div>
                    <div className={styles.priceRow}>
                        <span className={styles.price}>{formatPrice(price)}</span>
                        {oldPrice && oldPrice > price && (
                            <span className={styles.oldPrice}>{formatPrice(oldPrice)}</span>
                        )}
                    </div>

                    <button className={styles.addToCartBtn} onClick={handleAddClick} type="button">
                        <ShoppingBag size={18} weight="regular" />
                        <span>Ver / Comprar</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
