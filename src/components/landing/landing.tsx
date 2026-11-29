"use client";

import { EyeOff, MapPin } from "lucide-react";
import Link from "next/link";
import { ClaimTag } from "@/components/brand/claim-tag";
import { Logo, ServiceIcon } from "@/components/brand/icons";
import { useI18n } from "@/components/providers";
import { LanguageToggle, ThemeToggle } from "@/components/toggles";
import { LinkButton } from "@/components/ui";
import { IRONING_MINIMUM_EGP, SERVICE_TYPES, SERVICES } from "@/lib/domain";
import { DispatchMap } from "./dispatch-map";

const shell = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export function Landing() {
  const { t, locale, href } = useI18n();

  const steps = [
    [t("Describe the job", "اوصف المطلوب"), t("Pick a service, list your pieces, add photos.", "اختر الخدمة، سجل القطع، وأضف صور.")],
    [t("Compare quotes", "قارن العروض"), t("Nearby tailors reply with a price and a time.", "الترزية القريبين يردوا بالسعر والمدة.")],
    [t("Hand it over", "سلّم القطع"), t("A one-time code confirms the pickup.", "كود لمرة واحدة يؤكد الاستلام.")],
    [t("Follow the work", "تابع الشغل"), t("See when it starts and when it's ready.", "اعرف متى بدأ ومتى أصبح جاهزًا.")],
    [t("Get it back", "استلم قطعك"), t("A second code confirms the return.", "كود ثانٍ يؤكد الرجوع.")],
  ];

  return (
    <>
      <div className="twill text-white">
        <header className={`${shell} flex items-center justify-between gap-3 py-4`}>
          <Link href={href("/")} aria-label="TailorEG">
            <Logo className="max-[420px]:[&>span]:sr-only" />
          </Link>
          <nav aria-label={t("Main", "الرئيسية")} className="hidden items-center gap-7 text-sm font-medium text-white/80 lg:flex">
            <a href="#services" className="hover:text-white">{t("Services", "الخدمات")}</a>
            <a href="#how" className="hover:text-white">{t("How it works", "كيف تعمل")}</a>
            <a href="#tailors" className="hover:text-white">{t("For tailors", "للترزية")}</a>
          </nav>
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
            <LinkButton href={href("/login")} variant="tape" size="sm" className="ms-1 whitespace-nowrap">
              {t("Sign in", "دخول")}
            </LinkButton>
          </div>
        </header>

        <section className={`${shell} grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pb-24 lg:pt-14`}>
          <div>
            <h1 className="text-[clamp(2.5rem,6.4vw,4.6rem)] font-extrabold leading-[1.04] tracking-tight rtl:leading-[1.35] rtl:tracking-normal">
              {t("Your tailor is around the corner.", "الترزي أقرب ممّا تتخيل.")}
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/80">
              {t(
                "Ask for an alteration, a repair or ironing. Tailors near you send their price, and you choose.",
                "اطلب تعديل أو تصليح أو مكواة. الترزية القريبين يبعتوا أسعارهم وأنت تختار.",
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={href("/register")} variant="tape" size="lg" className="max-sm:w-full">
                {t("Request a tailor", "اطلب ترزي")}
              </LinkButton>
              <LinkButton href={href("/register?role=tailor")} variant="ghost" size="lg" className="border border-white/30 text-white! hover:bg-white/10! max-sm:w-full">
                {t("Join as a tailor", "انضم كترزي")}
              </LinkButton>
            </div>
          </div>
          <DispatchMap />
        </section>
        <div className="tape-ticks h-5" aria-hidden />
      </div>

      <main>
        <section id="services" className={`${shell} py-20`}>
          <h2 className="max-w-md text-3xl sm:text-4xl">{t("What do your clothes need?", "هدومك محتاجة إيه؟")}</h2>
          <ul className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-3">
            {SERVICE_TYPES.map((type, index) => (
              <li key={type} className="relative">
                {/* hang tag */}
                <svg viewBox="0 0 40 40" className="absolute -top-8 start-7 z-10 size-10" aria-hidden>
                  <path d="M20 34C6 28 8 4 20 4s14 20 3 29" fill="none" stroke="var(--thread)" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <article
                  className="flex h-full flex-col rounded-b-3xl rounded-t-[3.5rem] border border-line bg-surface p-7 pt-14 shadow-lift"
                  style={{ rotate: `${[-1.2, 0.7, -0.5][index]}deg` }}
                >
                  <span className="absolute start-11 top-3 size-3.5 rounded-full border-2 border-line bg-bg" aria-hidden />
                  <ServiceIcon type={type} className="size-14 text-primary" />
                  <h3 className="mt-5 text-2xl">{SERVICES[type][locale]}</h3>
                  <p className="mt-2 text-muted">{SERVICES[type].blurb[locale]}</p>
                  {type === "ironing" && (
                    <p className="mt-4 w-fit rounded-lg bg-warn-soft px-3 py-1.5 text-sm font-semibold text-warn">
                      {t(`Orders from EGP ${IRONING_MINIMUM_EGP}`, `الطلب من ${IRONING_MINIMUM_EGP} ج.م`)}
                    </p>
                  )}
                </article>
              </li>
            ))}
          </ul>
        </section>

        <section id="how" className="border-y border-line bg-surface">
          <div className={`${shell} py-20`}>
            <h2 className="text-3xl sm:text-4xl">{t("From your door and back again", "من باب بيتك وإليه")}</h2>
            <ol className="relative mt-12 grid gap-8 lg:grid-cols-5 lg:gap-5">
              <div className="stitch absolute inset-x-6 top-6 hidden text-thread lg:block" aria-hidden />
              <div className="absolute bottom-6 start-6 top-6 border-s-2 border-dashed border-thread lg:hidden" aria-hidden />
              {steps.map(([title, body], index) => (
                <li key={title} className="relative flex gap-4 lg:block">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-tape font-display text-lg font-bold text-tape-ink ring-8 ring-surface">
                    {index + 1}
                  </span>
                  <div className="lg:mt-5">
                    <h3 className="text-lg">{title}</h3>
                    <p className="mt-1 text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${shell} grid items-center gap-14 py-20 lg:grid-cols-2`}>
          <div>
            <h2 className="text-3xl sm:text-4xl">{t("Your address stays yours until you choose", "عنوانك لا يظهر إلا لمن تختاره")}</h2>
            <p className="mt-4 max-w-lg text-muted">
              {t(
                "While tailors are quoting, they see only your area and a rough distance. The one you confirm gets the full address.",
                "أثناء تقديم العروض يرى الترزية منطقتك ومسافة تقريبية فقط. ومن تختاره وحده يحصل على العنوان بالكامل.",
              )}
            </p>
            <div className="mt-8 grid max-w-lg gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                  <EyeOff className="size-4" aria-hidden />
                  {t("While quoting", "أثناء العروض")}
                </p>
                <p className="mt-2 font-display font-semibold">{t("Maadi", "المعادي")}</p>
                <p className="text-sm text-muted">{t("About 1.4 km away", "على بعد 1.4 كم تقريبًا")}</p>
              </div>
              <div className="rounded-2xl border-2 border-ok bg-ok-soft p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ok">
                  <MapPin className="size-4" aria-hidden />
                  {t("After you choose", "بعد الاختيار")}
                </p>
                <p className="mt-2 font-display font-semibold">{t("14 Road 231", "14 شارع 231")}</p>
                <p className="text-sm text-muted">{t("Floor 3, flat 7, Maadi", "الدور 3، شقة 7، المعادي")}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-start justify-center gap-6">
            <ClaimTag
              className="-rotate-6"
              title={t("Pickup code", "كود الاستلام")}
              code="482913"
              hint={t("Share it when you hand over", "قله عند التسليم")}
            />
            <ClaimTag
              className="mt-12 rotate-3"
              title={t("Return code", "كود الإرجاع")}
              code="705264"
              hint={t("Share it when it's back", "قله عند الاستلام")}
              quiet
            />
          </div>
        </section>

        <section id="tailors" className="tape-ticks">
          <div className={`${shell} flex flex-wrap items-center justify-between gap-8 py-20 text-tape-ink`}>
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl">{t("Run a workshop? The work comes to you.", "عندك ورشة؟ الشغل هيجيلك.")}</h2>
              <p className="mt-3 text-lg">
                {t(
                  "Get requests from your own streets, name your price, and take only the jobs you want.",
                  "استقبل طلبات من منطقتك، حدد سعرك، وخذ الشغل الذي يناسبك فقط.",
                )}
              </p>
            </div>
            <LinkButton href={href("/register?role=tailor")} size="lg" className="bg-denim! text-white! hover:bg-denim-2!">
              {t("Apply as a tailor", "سجّل كترزي")}
            </LinkButton>
          </div>
        </section>
      </main>

      <footer className="twill text-white/70">
        <div className={`${shell} flex flex-wrap items-center justify-between gap-4 py-10 text-sm`}>
          <Logo className="text-white" />
          <p>{t("Alterations, repairs and ironing in Egypt.", "تعديل وتصليح ومكواة في مصر.")}</p>
        </div>
      </footer>
    </>
  );
}
