import { useState, useEffect, useRef, FormEvent, KeyboardEvent } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import styles from "./header.module.css";
import { MagnifyingGlass, Heart, User, ShoppingBag, SignOut } from "@phosphor-icons/react";
import Link from "next/link";
import type { Product, PaginatedResponse } from "@/types";
import { useCart } from "@/context/CartContext";
import { authClient } from "@/lib/auth-client";

type HeaderProps = {
    searchQuery?: string;
    onSearchChange?: (value: string) => void;
};

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export default function Header({ searchQuery, onSearchChange }: HeaderProps = {}) {
    const router = useRouter();
    const { totalItems, openDrawer } = useCart();
    const { data: session } = authClient.useSession();
    const [localSearch, setLocalSearch] = useState("");
    const [suggestions, setSuggestions] = useState<Product[]>([]);
    const [totalMatches, setTotalMatches] = useState(0);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const searchBoxRef = useRef<HTMLFormElement>(null);

    const isControlled = onSearchChange !== undefined;
    const inputValue = isControlled ? (searchQuery ?? "") : localSearch;

    // Fecha o dropdown ao clicar fora
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                searchBoxRef.current &&
                !searchBoxRef.current.contains(event.target as Node)
            ) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Fecha o dropdown ao mudar de rota
    useEffect(() => {
        setDropdownOpen(false);
        setActiveIndex(-1);
    }, [router.asPath]);

    // Busca até 3 sugestões em tempo real conforme o usuário digita
    useEffect(() => {
        const term = inputValue.trim();
        if (!term) {
            setSuggestions([]);
            setTotalMatches(0);
            setLoadingSuggestions(false);
            setActiveIndex(-1);
            return;
        }

        let cancelled = false;
        setLoadingSuggestions(true);

        const timer = setTimeout(async () => {
            try {
                const res = await axios.get<PaginatedResponse<Product>>("/api/products", {
                    params: {
                        page: 1,
                        size: 3,
                        search: term,
                    },
                });
                if (!cancelled) {
                    setSuggestions(res.data.data.slice(0, 3));
                    setTotalMatches(res.data.total ?? res.data.data.length);
                    setActiveIndex(-1);
                }
            } catch (err) {
                if (!cancelled) {
                    console.error("Erro ao buscar sugestões:", err);
                    setSuggestions([]);
                    setTotalMatches(0);
                }
            } finally {
                if (!cancelled) {
                    setLoadingSuggestions(false);
                }
            }
        }, 180);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [inputValue]);

    function handleSelectSuggestion(product: Product) {
        setDropdownOpen(false);
        setActiveIndex(-1);
        router.push(`/products/${product.id}`);
    }

    function handleSearchSubmit(e: FormEvent) {
        e.preventDefault();
        if (activeIndex >= 0 && suggestions[activeIndex]) {
            handleSelectSuggestion(suggestions[activeIndex]);
            return;
        }

        setDropdownOpen(false);
        const term = inputValue.trim();
        if (!isControlled) {
            router.push(term ? `/products?search=${encodeURIComponent(term)}` : "/products");
        }
    }

    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!dropdownOpen) return;

        if (e.key === "Escape") {
            setDropdownOpen(false);
            setActiveIndex(-1);
        } else if (e.key === "ArrowDown" && suggestions.length > 0) {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % suggestions.length);
        } else if (e.key === "ArrowUp" && suggestions.length > 0) {
            e.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
        }
    }

    const showDropdown = dropdownOpen && inputValue.trim().length > 0;

    return (
        <header className={styles.header}>
            <div className={styles.headerContainer}>
                {/* Logo & Marca com animação no hover */}
                <Link href="/" className={styles.logoLink} aria-label="Rise Sousa Beauty">
                    <div className={styles.logoBadge}>
                        <img
                            src="/logo.svg"
                            alt="Rise Sousa Beauty"
                            className={styles.logoImg}
                        />
                        <span className={styles.logoText}>Rise Sousa Beauty</span>
                    </div>
                </Link>

                {/* Categorias e Marcas de navegação */}
                <nav className={styles.navMenu}>
                    <Link href="/products?brand=natura" className={styles.navLink}>
                        Natura
                    </Link>
                    <Link href="/products?brand=demillus" className={styles.navLink}>
                        DeMillus
                    </Link>
                    <Link href="/products?category=perfumaria" className={styles.navLink}>
                        Perfumaria
                    </Link>
                    <Link href="/products?category=lingerie" className={styles.navLink}>
                        Lingerie
                    </Link>
                </nav>

                {/* Barra de Pesquisa com sugestões em tempo real */}
                <form
                    ref={searchBoxRef}
                    className={styles.searchBox}
                    onSubmit={handleSearchSubmit}
                >
                    <MagnifyingGlass className={styles.searchIcon} size={18} weight="regular" />
                    <input
                        className={styles.searchInput}
                        type="text"
                        placeholder="Buscar produtos..."
                        value={inputValue}
                        onFocus={() => {
                            if (inputValue.trim()) setDropdownOpen(true);
                        }}
                        onChange={(e) => {
                            const val = e.target.value;
                            if (isControlled) {
                                onSearchChange(val);
                            } else {
                                setLocalSearch(val);
                            }
                            setDropdownOpen(val.trim().length > 0);
                        }}
                        onKeyDown={handleKeyDown}
                        aria-autocomplete="list"
                        aria-expanded={showDropdown}
                    />

                    {showDropdown && (
                        <div className={styles.suggestionsDropdown} role="listbox">
                            {loadingSuggestions ? (
                                <div className={styles.suggestionEmpty}>Buscando...</div>
                            ) : suggestions.length === 0 ? (
                                <div className={styles.suggestionEmpty}>
                                    Nenhum produto encontrado para &ldquo;{inputValue.trim()}&rdquo;
                                </div>
                            ) : (
                                <>
                                    {suggestions.map((item, idx) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            role="option"
                                            aria-selected={idx === activeIndex}
                                            className={`${styles.suggestionItem} ${
                                                idx === activeIndex ? styles.suggestionItemActive : ""
                                            }`}
                                            onClick={() => handleSelectSuggestion(item)}
                                        >
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className={styles.suggestionThumb}
                                                />
                                            ) : (
                                                <div className={styles.suggestionThumbFallback}>
                                                    {item.name.slice(0, 2).toUpperCase()}
                                                </div>
                                            )}

                                            <div className={styles.suggestionInfo}>
                                                <span className={styles.suggestionName}>
                                                    {item.name}
                                                </span>
                                                <span className={styles.suggestionMeta}>
                                                    {[item.brand_name, item.category_name]
                                                        .filter(Boolean)
                                                        .join(" • ")}
                                                </span>
                                            </div>

                                            <span className={styles.suggestionPrice}>
                                                {currencyFormatter.format(item.price)}
                                            </span>
                                        </button>
                                    ))}

                                    {totalMatches > suggestions.length && (
                                        <Link
                                            href={`/products?search=${encodeURIComponent(
                                                inputValue.trim()
                                            )}`}
                                            className={styles.suggestionFooter}
                                            onClick={() => setDropdownOpen(false)}
                                        >
                                            Ver todos os {totalMatches} resultados →
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </form>

                {/* Ações / Ícones à direita */}
                <div className={styles.actions}>
                    <button className={styles.actionBtn} aria-label="Favoritos" type="button">
                        <Heart size={20} weight="regular" />
                    </button>
                    {session?.user ? (
                        <button
                            className={styles.actionBtn}
                            aria-label={`Sair (${session.user.name})`}
                            title={`Conectado como ${session.user.name} — clique para sair`}
                            type="button"
                            onClick={() => authClient.signOut()}
                        >
                            <SignOut size={20} weight="regular" />
                        </button>
                    ) : (
                        <Link
                            href="/login"
                            className={styles.actionBtn}
                            aria-label="Entrar na Minha Conta"
                            title="Entrar com Google"
                        >
                            <User size={20} weight="regular" />
                        </Link>
                    )}
                    <button
                        className={styles.actionBtn}
                        aria-label="Carrinho de Compras"
                        type="button"
                        onClick={openDrawer}
                        data-testid="header-cart-btn"
                    >
                        <ShoppingBag size={20} weight="regular" />
                        {totalItems > 0 && <span className={styles.badge}>{totalItems}</span>}
                    </button>
                    <div className={styles.discountBadge}>
                        <span>80%</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
