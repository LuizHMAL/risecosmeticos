import { useState, useEffect, FormEvent } from "react";
import axios from "axios";
import { useCart } from "@/context/CartContext";
import { authClient } from "@/lib/auth-client";
import styles from "./cartDrawer.module.css";
import {
  X,
  Trash,
  ShoppingBag,
  WhatsappLogo,
  CheckCircle,
} from "@phosphor-icons/react";
import type { ReviewOrder } from "@/types";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function CartDrawer() {
  const {
    items,
    totalItems,
    totalAmount,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const { data: session } = authClient.useSession();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{
    order: ReviewOrder;
    whatsapp_url: string;
  } | null>(null);

  useEffect(() => {
    if (session?.user) {
      setCustomerName((prev) => prev || session.user.name || "");
      setCustomerEmail((prev) => prev || session.user.email || "");
    }
  }, [session]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await axios.post<{ order: ReviewOrder; whatsapp_url: string }>(
        "/api/checkout",
        {
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          delivery_address: deliveryAddress,
          notes,
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
          })),
        }
      );

      setCompletedOrder(res.data);
      clearCart();
      window.open(res.data.whatsapp_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : "Não foi possível registrar o pedido.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.overlay} onClick={closeDrawer}>
      <aside
        className={styles.drawer}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Carrinho de compras"
      >
        <div className={styles.header}>
          <div className={styles.headerTitle}>
            <ShoppingBag size={22} weight="bold" />
            <h2>Meu Carrinho ({totalItems})</h2>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => {
              setCompletedOrder(null);
              closeDrawer();
            }}
            aria-label="Fechar carrinho"
          >
            <X size={20} />
          </button>
        </div>

        <div className={styles.body}>
          {completedOrder ? (
            <div className={styles.successState}>
              <CheckCircle size={48} weight="fill" className={styles.successIcon} />
              <h3>Pedido #{completedOrder.order.order_code} registrado!</h3>
              <p>
                Seu pedido foi salvo com segurança e está{" "}
                <strong>aguardando vistoria e aprovação</strong> pela nossa
                equipe. Envie a mensagem no WhatsApp para confirmar o pagamento e
                a entrega.
              </p>
              <div className={styles.summaryBox}>
                <span>Total validado:</span>
                <strong>{brl.format(completedOrder.order.total_amount)}</strong>
              </div>
              <a
                href={completedOrder.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappBtn}
              >
                <WhatsappLogo size={20} weight="fill" />
                Abrir pedido no WhatsApp
              </a>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  setCompletedOrder(null);
                  closeDrawer();
                }}
              >
                Continuar comprando
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={46} className={styles.emptyIcon} />
              <p>Seu carrinho está vazio.</p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={closeDrawer}
              >
                Explorar produtos
              </button>
            </div>
          ) : (
            <>
              <div className={styles.itemList}>
                {items.map((item) => (
                  <div key={item.product_id} className={styles.itemRow}>
                    <img
                      src={item.image}
                      alt={item.name}
                      className={styles.itemThumb}
                    />
                    <div className={styles.itemInfo}>
                      <div className={styles.itemName}>{item.name}</div>
                      <div className={styles.itemPrice}>
                        {brl.format(item.price)}
                      </div>
                      <div className={styles.qtyRow}>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity - 1)
                          }
                          aria-label="Diminuir quantidade"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity + 1)
                          }
                          aria-label="Aumentar quantidade"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => removeItem(item.product_id)}
                      aria-label="Remover item"
                    >
                      <Trash size={17} />
                    </button>
                  </div>
                ))}
              </div>

              <div className={styles.totalRow}>
                <span>Subtotal</span>
                <strong>{brl.format(totalAmount)}</strong>
              </div>

              <form onSubmit={handleCheckoutSubmit} className={styles.form}>
                <h4>Dados para vistoria e entrega (MG)</h4>
                {error && <div className={styles.errorBox}>{error}</div>}

                <input
                  type="text"
                  required
                  placeholder="Seu nome completo *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <input
                  type="tel"
                  required
                  placeholder="Seu WhatsApp com DDD * (ex: 31 99999-9999)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
                <input
                  type="email"
                  placeholder="Seu e-mail (opcional)"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
                <input
                  type="text"
                  required
                  placeholder="Endereço / Bairro / Cidade (MG) *"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
                <textarea
                  rows={2}
                  placeholder="Observações (tamanho, cor, forma de pagamento...)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                <button
                  type="submit"
                  className={styles.whatsappBtn}
                  disabled={submitting}
                >
                  <WhatsappLogo size={20} weight="fill" />
                  {submitting
                    ? "Registrando pedido..."
                    : "Finalizar pelo WhatsApp"}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
