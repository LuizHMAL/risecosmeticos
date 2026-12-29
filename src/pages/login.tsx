import { useState, FormEvent } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import Header from "@/app/components/header";
import Footer from "@/app/components/footer";
import { authClient } from "@/lib/auth-client";
import styles from "@/styles/login.module.css";
import { GoogleLogo, ShieldCheck } from "@phosphor-icons/react";

export default function LoginPage() {
  const router = useRouter();
  const callbackURL =
    typeof router.query.next === "string" && router.query.next.startsWith("/")
      ? router.query.next
      : "/";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
      if (res?.error) {
        setError(
          res.error.message ||
            "Login com Google ainda não configurado neste ambiente."
        );
      }
    } catch {
      setError(
        "Não foi possível iniciar o login com Google. Verifique GOOGLE_CLIENT_ID e DATABASE_URL."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "register") {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Erro ao criar conta.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "E-mail ou senha inválidos.");
          return;
        }
      }
      router.push(callbackURL);
    } catch {
      setError("Erro ao autenticar. Verifique a conexão com o banco.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Entrar | Rise Sousa Beauty</title>
      </Head>

      <div className={styles.page}>
        <Header />

        <main className={styles.main}>
          <div className={styles.card}>
            <div className={styles.header}>
              <div className={styles.iconBadge}>
                <ShieldCheck size={28} weight="duotone" />
              </div>
              <h1>{mode === "login" ? "Entrar na sua conta" : "Criar conta"}</h1>
              <p>
                Use sua conta Google para finalizar pedidos com rapidez e acompanhar
                suas compras na Rise Sousa Beauty.
              </p>
            </div>

            {error && <div className={styles.errorBox}>{error}</div>}

            <button
              type="button"
              className={styles.googleBtn}
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              <GoogleLogo size={20} weight="bold" />
              <span>Continuar com Google</span>
            </button>

            <div className={styles.divider}>
              <span>ou com e-mail</span>
            </div>

            <form onSubmit={handleEmailSubmit} className={styles.form}>
              {mode === "register" && (
                <label className={styles.field}>
                  <span>Nome completo</span>
                  <input
                    type="text"
                    required
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              )}

              <label className={styles.field}>
                <span>E-mail</span>
                <input
                  type="email"
                  required
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className={styles.field}>
                <span>Senha</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
              >
                {loading
                  ? "Aguarde..."
                  : mode === "login"
                    ? "Entrar"
                    : "Criar conta"}
              </button>
            </form>

            <div className={styles.switchRow}>
              {mode === "login" ? (
                <>
                  <span>Ainda não tem conta?</span>
                  <button type="button" onClick={() => setMode("register")}>
                    Cadastre-se
                  </button>
                </>
              ) : (
                <>
                  <span>Já possui conta?</span>
                  <button type="button" onClick={() => setMode("login")}>
                    Fazer login
                  </button>
                </>
              )}
            </div>

            <Link href="/" className={styles.backHome}>
              ← Voltar para a loja
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
