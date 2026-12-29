import { useState, useEffect } from "react";
import { SlidersHorizontal, X } from "@phosphor-icons/react";
import styles from "./filterPopup.module.css";
import type { Brand, Category } from "@/types";

type FilterPopupProps = {
  brands: Brand[];
  categories: Category[];
  selectedBrand: string;
  selectedCategory: string;
  searchQuery?: string;
  onApply: (next: { brand: string; category: string }) => void;
  onClearSearch?: () => void;
};

export function FilterPopup({
  brands,
  categories,
  selectedBrand,
  selectedCategory,
  searchQuery = "",
  onApply,
  onClearSearch,
}: FilterPopupProps) {
  const [open, setOpen] = useState(false);
  const [draftBrand, setDraftBrand] = useState(selectedBrand);
  const [draftCategory, setDraftCategory] = useState(selectedCategory);

  useEffect(() => {
    if (open) {
      setDraftBrand(selectedBrand);
      setDraftCategory(selectedCategory);
    }
  }, [open, selectedBrand, selectedCategory]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const activeBrandObj = brands.find((b) => b.slug === selectedBrand);
  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const trimmedSearch = searchQuery.trim();

  const activeCount =
    (selectedBrand ? 1 : 0) +
    (selectedCategory ? 1 : 0) +
    (trimmedSearch && onClearSearch ? 1 : 0);

  function handleApply() {
    onApply({ brand: draftBrand, category: draftCategory });
    setOpen(false);
  }

  function handleClearDraft() {
    setDraftBrand("");
    setDraftCategory("");
  }

  function handleClearAllActive() {
    onApply({ brand: "", category: "" });
    if (onClearSearch && trimmedSearch) {
      onClearSearch();
    }
  }

  return (
    <div className={styles.bar}>
      <button
        type="button"
        className={`${styles.triggerBtn} ${activeCount > 0 ? styles.triggerBtnActive : ""}`}
        onClick={() => setOpen(true)}
        data-testid="open-filters-btn"
      >
        <SlidersHorizontal size={17} weight="bold" />
        <span>Filtros</span>
        {activeCount > 0 && <span className={styles.countBadge}>{activeCount}</span>}
      </button>

      {/* Mostra fora do popup APENAS os filtros ativos */}
      <div className={styles.activeChips}>
        {selectedBrand && (
          <span className={styles.activeChip}>
            <span className={styles.chipPrefix}>Marca:</span>{" "}
            {activeBrandObj?.name ?? selectedBrand}
            <button
              type="button"
              className={styles.chipRemove}
              onClick={() => onApply({ brand: "", category: selectedCategory })}
              aria-label="Remover filtro de marca"
            >
              <X size={13} weight="bold" />
            </button>
          </span>
        )}

        {selectedCategory && (
          <span className={styles.activeChip}>
            <span className={styles.chipPrefix}>Categoria:</span>{" "}
            {activeCategoryObj?.name ?? selectedCategory}
            <button
              type="button"
              className={styles.chipRemove}
              onClick={() => onApply({ brand: selectedBrand, category: "" })}
              aria-label="Remover filtro de categoria"
            >
              <X size={13} weight="bold" />
            </button>
          </span>
        )}

        {trimmedSearch && onClearSearch && (
          <span className={styles.activeChip}>
            <span className={styles.chipPrefix}>Busca:</span> &ldquo;{trimmedSearch}&rdquo;
            <button
              type="button"
              className={styles.chipRemove}
              onClick={onClearSearch}
              aria-label="Remover busca"
            >
              <X size={13} weight="bold" />
            </button>
          </span>
        )}

        {activeCount > 1 && (
          <button
            type="button"
            className={styles.clearAllLink}
            onClick={handleClearAllActive}
          >
            Limpar todos
          </button>
        )}
      </div>

      {/* Popup de seleção de filtros estilo Mercado Livre */}
      {open && (
        <div
          className={styles.overlay}
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className={styles.popup}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-popup-title"
          >
            <div className={styles.popupHeader}>
              <h3 id="filter-popup-title">Filtrar produtos</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setOpen(false)}
                aria-label="Fechar filtros"
              >
                <X size={20} />
              </button>
            </div>

            <div className={styles.popupBody}>
              <div className={styles.section}>
                <h4 className={styles.sectionLabel}>Marca</h4>
                <div className={styles.optionGrid}>
                  <button
                    type="button"
                    className={`${styles.optionBtn} ${
                      draftBrand === "" ? styles.optionBtnSelected : ""
                    }`}
                    onClick={() => setDraftBrand("")}
                  >
                    Todas as marcas
                  </button>
                  {brands.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`${styles.optionBtn} ${
                        draftBrand === b.slug ? styles.optionBtnSelected : ""
                      }`}
                      onClick={() =>
                        setDraftBrand(draftBrand === b.slug ? "" : b.slug)
                      }
                    >
                      <span>{b.name}</span>
                      {typeof b.product_count === "number" && (
                        <span className={styles.optionCount}>({b.product_count})</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.section}>
                <h4 className={styles.sectionLabel}>Categoria</h4>
                <div className={styles.optionGrid}>
                  <button
                    type="button"
                    className={`${styles.optionBtn} ${
                      draftCategory === "" ? styles.optionBtnSelected : ""
                    }`}
                    onClick={() => setDraftCategory("")}
                  >
                    Todas as categorias
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`${styles.optionBtn} ${
                        draftCategory === c.slug ? styles.optionBtnSelected : ""
                      }`}
                      onClick={() =>
                        setDraftCategory(draftCategory === c.slug ? "" : c.slug)
                      }
                    >
                      <span>{c.name}</span>
                      {typeof c.product_count === "number" && (
                        <span className={styles.optionCount}>({c.product_count})</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.popupFooter}>
              <button
                type="button"
                className={styles.clearBtn}
                onClick={handleClearDraft}
                disabled={!draftBrand && !draftCategory}
              >
                Limpar
              </button>
              <button
                type="button"
                className={styles.applyBtn}
                onClick={handleApply}
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
