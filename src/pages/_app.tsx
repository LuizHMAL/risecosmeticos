import type { AppProps } from "next/app";
import "../styles/globals.css";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/app/components/cartDrawer";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <CartProvider>
      <Component {...pageProps} />
      <CartDrawer />
    </CartProvider>
  );
}
