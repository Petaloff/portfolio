import { getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/cms";
import { DiscordStatus } from "@/components/DiscordStatus";
import { Magnetic } from "@/components/motion/Magnetic";
import { Words } from "@/components/motion/Words";
import { Reveal } from "@/components/Reveal";
import { LiteVoxels } from "@/components/three/LiteVoxels";
import { LiteHint } from "@/components/ui/Controls";
import { Link } from "@/i18n/navigation";
import { HeroFrame } from "@/components/sections/HeroFrame";
import { Intro } from "@/components/sections/Intro";

export async function Hero() {
  const { hidden } = await getSettings();
  const t = await getTranslations("hero");

  return (
    <>
      <HeroFrame>
        <LiteVoxels />
        {/* Phones have no 3D scene, so the nickname is plain type there */}
        <p aria-hidden className="mb-9 font-mono text-[15vw] leading-none font-bold tracking-tighter md:hidden">
          PETALOFF<span className="text-accent">_</span>
        </p>
        <Reveal>
          <p className="font-mono text-xs tracking-[0.25em] text-accent uppercase">
            <span className="md:hidden">Kotlin · Java · TypeScript</span>
            <span className="hidden md:inline">{t("kicker")}</span>
          </p>
        </Reveal>
        <h1 className="mt-4 max-w-4xl text-[clamp(2rem,10.8vw,3rem)] leading-[1.02] font-semibold tracking-tighter text-balance md:text-[clamp(3rem,6.3vw,5.5rem)]">
          <Words text={t("title")} delay={0.1} />
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-6 max-w-xl text-lg text-pretty text-muted">{t("lead")}</p>
        </Reveal>
        <Reveal delay={0.3} className="mt-7 flex flex-wrap items-center gap-3 md:gap-6">
          {!hidden.includes("projects") && (
            <Magnetic>
              <Link
                href="/#projects"
                className="shine group inline-flex items-center gap-2 border border-fg bg-fg px-6 py-3 text-sm font-medium text-bg transition-[background-color,border-color,box-shadow] duration-300 hover:border-accent hover:bg-accent hover:shadow-[0_0_40px_-8px_var(--accent)]"
              >
                {t("cta")}
                <span className="inline-block transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
              </Link>
            </Magnetic>
          )}
          {!hidden.includes("contact") && (
            <Magnetic>
              <Link
                href="/#contact"
                className="group inline-flex items-center gap-2 border border-line px-6 py-3 text-sm font-medium text-fg transition-[border-color,color] duration-300 hover:border-accent hover:text-accent"
              >
                {t("write")}
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-0.5">→</span>
              </Link>
            </Magnetic>
          )}
          <DiscordStatus />
        </Reveal>
        <LiteHint />
      </HeroFrame>
      {/* Outside the frame, which stays hidden while the intro is up */}
      <Intro hint={t("scroll")} skip={t("skip")} />
    </>
  );
}
