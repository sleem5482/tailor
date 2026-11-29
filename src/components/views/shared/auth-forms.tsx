"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Scissors, ShieldCheck, Shirt } from "lucide-react";
import { useHydrated, useI18n } from "@/components/providers";
import { Button, Input, Notice, Segmented } from "@/components/ui";
import { api, authApi } from "@/lib/api";
import { toUser } from "@/lib/normalize";
import type { Role } from "@/lib/types";

const cleanPhone = (value: string) => value.replace(/[\s()-]/g, "");

/** After sign-in: go back to the page that asked for it, otherwise the role's home. */
async function enterApp(locale: string) {
  const user = toUser(await api("me"));
  const next = new URLSearchParams(window.location.search).get("next");
  const allowed = next && next.startsWith(`/${locale}/${user.role}`) && !next.includes("..");
  window.location.assign(allowed ? next : `/${locale}/${user.role}`);
}

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}

const DEMO_ACCOUNTS: { role: Role; phone: string; icon: typeof Shirt; en: string; ar: string }[] = [
  { role: "customer", phone: "+201000000001", icon: Shirt, en: "Customer", ar: "عميل" },
  { role: "tailor", phone: "+201000000002", icon: Scissors, en: "Tailor", ar: "ترزي" },
  { role: "admin", phone: "+201000000000", icon: ShieldCheck, en: "Admin", ar: "مدير" },
];

export function LoginForm() {
  const { t, locale, href } = useI18n();
  const hydrated = useHydrated();
  const { busy, error, run, setError } = useSubmit();
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    fetch("/api/mode")
      .then((r) => r.json())
      .then((data: { demo?: boolean }) => setDemo(Boolean(data.demo)))
      .catch(() => {});
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    run(async () => {
      const number = cleanPhone(phone);
      if (mode === "password") {
        await authApi("login", { phone: number, password });
      } else if (!sent) {
        await authApi("otp-request", { phone: number });
        setSent(true);
        return;
      } else {
        await authApi("otp-verify", { phone: number, code });
      }
      await enterApp(locale);
    });
  };

  return (
    <>
      <h1 className="text-3xl">{t("Sign in", "تسجيل الدخول")}</h1>
      <p className="mt-2 text-muted">
        {t("New here?", "مستخدم جديد؟")}{" "}
        <Link href={href("/register")} className="font-semibold text-primary underline underline-offset-4">
          {t("Create an account", "أنشئ حسابًا")}
        </Link>
      </p>

      <div className="mt-7">
        <Segmented
          label={t("Sign-in method", "طريقة الدخول")}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setError("");
            setSent(false);
          }}
          options={[
            { value: "password", label: t("Password", "كلمة المرور") },
            { value: "otp", label: t("Code by phone", "كود على الموبايل") },
          ]}
        />
      </div>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Input
          label={t("Phone number", "رقم الموبايل")}
          type="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="+20 10 1234 5678"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setSent(false);
          }}
        />
        {mode === "password" && (
          <Input
            label={t("Password", "كلمة المرور")}
            type="password"
            dir="ltr"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {mode === "otp" && sent && (
          <Input
            label={t("Verification code", "كود التحقق")}
            hint={t("We sent a code to your phone.", "أرسلنا كودًا إلى موبايلك.")}
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        )}
        {error && (
          <Notice tone="bad">
            <span dir="auto">{error}</span>
          </Notice>
        )}
        <Button type="submit" size="lg" busy={busy} disabled={!hydrated}>
          {mode === "password"
            ? t("Sign in", "دخول")
            : sent
              ? t("Verify and sign in", "تأكيد ودخول")
              : t("Send code", "أرسل الكود")}
        </Button>
      </form>

      {demo && (
        <section className="mt-9 rounded-2xl border-2 border-dashed border-line p-4">
          <h2 className="text-base">{t("Try the demo", "جرّب النسخة التجريبية")}</h2>
          <p className="mt-1 text-sm text-muted">
            {t("Sample data, no backend needed. Pick a side:", "بيانات تجريبية بدون خادم. اختر دورًا:")}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await authApi("login", { phone: account.phone, password: "password123" });
                    await enterApp(locale);
                  })
                }
                className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-surface p-3 text-sm font-semibold hover:border-primary disabled:opacity-50"
              >
                <account.icon className="size-5 text-primary" aria-hidden />
                {account[locale]}
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function RegisterForm() {
  const { t, locale, href } = useI18n();
  const hydrated = useHydrated();
  const { busy, error, run } = useSubmit();
  const [role, setRole] = useState<"customer" | "tailor">("customer");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("role") !== "tailor") return;
    const frame = requestAnimationFrame(() => setRole("tailor"));
    return () => cancelAnimationFrame(frame);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    run(async () => {
      await authApi("register", { phone: cleanPhone(phone), password, role, full_name: name.trim() || undefined });
      // Full load, so nothing cached from an earlier account survives.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}/${role === "tailor" ? "tailor/workshop" : "customer"}`);
    });
  };

  const roles = [
    { value: "customer" as const, icon: Shirt, title: t("I need tailoring", "أحتاج ترزي"), body: t("Send requests and compare quotes.", "أرسل طلبات وقارن العروض.") },
    { value: "tailor" as const, icon: Scissors, title: t("I'm a tailor", "أنا ترزي"), body: t("Receive requests near your workshop.", "استقبل طلبات قرب ورشتك.") },
  ];

  return (
    <>
      <h1 className="text-3xl">{t("Create your account", "أنشئ حسابك")}</h1>
      <p className="mt-2 text-muted">
        {t("Already registered?", "لديك حساب؟")}{" "}
        <Link href={href("/login")} className="font-semibold text-primary underline underline-offset-4">
          {t("Sign in", "سجّل الدخول")}
        </Link>
      </p>

      <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">{t("Account type", "نوع الحساب")}</legend>
          {roles.map((option) => (
            <label
              key={option.value}
              className={clsx(
                "cursor-pointer rounded-2xl border-2 p-4 has-focus-visible:outline-3 has-focus-visible:outline-tape-deep",
                role === option.value ? "border-primary bg-info-soft" : "border-line bg-surface",
              )}
            >
              <input
                type="radio"
                name="role"
                className="sr-only"
                checked={role === option.value}
                onChange={() => setRole(option.value)}
              />
              <option.icon className="size-6 text-primary" aria-hidden />
              <span className="mt-2 block font-display font-semibold">{option.title}</span>
              <span className="mt-1 block text-sm text-muted">{option.body}</span>
            </label>
          ))}
        </fieldset>
        <Input label={t("Full name", "الاسم بالكامل")} optional autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input
          label={t("Phone number", "رقم الموبايل")}
          type="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="+20 10 1234 5678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Input
          label={t("Password", "كلمة المرور")}
          hint={t("At least 8 characters.", "8 أحرف على الأقل.")}
          type="password"
          dir="ltr"
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <Notice tone="bad">
            <span dir="auto">{error}</span>
          </Notice>
        )}
        <Button type="submit" size="lg" busy={busy} disabled={!hydrated}>
          {t("Create account", "إنشاء الحساب")}
        </Button>
      </form>
    </>
  );
}
