"use client";

import { LogOut, Store } from "lucide-react";
import { useState } from "react";
import { useI18n, useToast } from "@/components/providers";
import { LanguageToggle, ThemeToggle } from "@/components/toggles";
import { Avatar, Button, Input, LinkButton, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api, authApi } from "@/lib/api";
import { useAction, useMe } from "@/lib/queries";
import type { User } from "@/lib/types";

export function Account() {
  const me = useMe();
  return me.data ? <Profile user={me.data} /> : <PageSkeleton />;
}

function Profile({ user }: { user: User }) {
  const { t, locale, href } = useI18n();
  const notify = useToast();
  const [name, setName] = useState(user.full_name);
  const [leaving, setLeaving] = useState(false);
  const save = useAction(
    () => api("me", { method: "PUT", body: { full_name: name.trim() } }),
    ["me"],
    () => notify(t("Profile saved", "تم حفظ البيانات")),
  );

  const roles = { customer: t("Customer", "عميل"), tailor: t("Tailor", "ترزي"), admin: t("Admin", "مدير") };

  const signOut = async () => {
    setLeaving(true);
    try {
      await authApi("logout");
      // A full load drops everything cached for this account.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}/login`);
    } catch (error) {
      setLeaving(false);
      notify((error as Error).message, "bad");
    }
  };

  return (
    <>
      <PageHeader title={t("Account", "حسابي")} />
      <div className="grid max-w-2xl gap-5">
        <Panel>
          <div className="mb-5 flex items-center gap-4">
            <Avatar name={user.full_name || user.phone} className="size-16! text-lg!" />
            <div>
              <p className="font-display text-lg font-bold" dir="auto">{user.full_name || t("No name yet", "لم يضف اسم")}</p>
              <p className="text-muted">
                <bdi dir="ltr">{user.phone}</bdi>
              </p>
              <p className="text-sm text-muted">{roles[user.role]}</p>
            </div>
          </div>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate(undefined);
            }}
          >
            <Input label={t("Full name", "الاسم بالكامل")} dir="auto" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            {save.error && (
              <Notice tone="bad">
                <span dir="auto">{save.error.message}</span>
              </Notice>
            )}
            <Button type="submit" busy={save.isPending} disabled={name.trim() === user.full_name} className="self-start">
              {t("Save changes", "حفظ التغييرات")}
            </Button>
          </form>
        </Panel>

        <Panel className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg">{t("Appearance and language", "المظهر واللغة")}</h2>
          <div className="flex gap-2">
            <LanguageToggle className="border border-line" />
            <ThemeToggle className="border border-line" />
          </div>
        </Panel>

        {user.role === "customer" && (
          <Panel className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg">{t("Are you a tailor too?", "هل أنت ترزي أيضًا؟")}</h2>
              <p className="text-muted">{t("Apply to receive requests near your workshop.", "قدّم لتستقبل طلبات قرب ورشتك.")}</p>
            </div>
            <LinkButton href={href("/tailor/workshop")} variant="outline">
              <Store className="size-4" aria-hidden />
              {t("Apply as a tailor", "قدّم كترزي")}
            </LinkButton>
          </Panel>
        )}

        <Button variant="danger" busy={leaving} onClick={signOut} className="justify-self-start">
          <LogOut className="size-4 rtl:rotate-180" aria-hidden />
          {t("Sign out", "تسجيل الخروج")}
        </Button>
      </div>
    </>
  );
}
