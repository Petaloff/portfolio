import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { getPosts } from "@/lib/content";
import { NavigationMenu } from "./NavigationMenu";
import { Logo } from "./Logo";
import { controlButton, LocaleSwitch, ModeToggle } from "./ui/Controls";

export async function Header() {
  const t = await getTranslations("nav");
  const other = (await getLocale()) === "ru" ? "en" : "ru";
  const links = [
    { href: "/#about", label: t("about") },
    { href: "/#projects", label: t("projects") },
    { href: "/#stack", label: t("stack") },
    ...((await getPosts()).length ? [{ href: "/blog", label: t("blog") }] : []),
    { href: "/changelog", label: t("changelog") },
    { href: "/now", label: t("now") },
    { href: "/#contact", label: t("contact") },
  ];
  return (
    <header data-intro-fade className="fixed inset-x-0 top-0 z-40 border-b border-line/60 bg-bg/70 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4">
        {t("skip")}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 md:px-8">
        <Link
          href="/"
          aria-label="Petaloff"
          className="group flex items-center gap-2.5 font-mono text-sm font-semibold tracking-tight"
        >
          <Logo className="h-5 w-4 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-12" />
          petaloff
        </Link>
        <nav className="hidden items-center gap-4 text-sm text-muted lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="relative transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-right after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 hover:text-fg hover:after:origin-left hover:after:scale-x-100"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <NavigationMenu links={[...links, { href: "/guestbook", label: t("guestbook") }]} />
          <div className="hidden md:block">
            <ModeToggle />
          </div>
          {/* The switch needs the pathname; until it streams in, it points at the other home page */}
          <Suspense
            fallback={
              <a className={controlButton} href={`/${other}`} lang={other}>
                {other.toUpperCase()}
              </a>
            }
          >
            <LocaleSwitch />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
