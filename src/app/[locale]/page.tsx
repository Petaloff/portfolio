import { getLocale, getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/JsonLd";
import { getSettings } from "@/lib/cms";
import { getProjects } from "@/lib/content";
import { Terminal } from "@/components/Terminal";
import { EditorWindow } from "@/components/sections/EditorWindow";
import { About } from "@/components/sections/About";
import { Activity } from "@/components/sections/Activity";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { LatestPosts } from "@/components/sections/LatestPosts";
import { Minecraft } from "@/components/sections/Minecraft";
import { Projects } from "@/components/sections/Projects";
import { Stack } from "@/components/sections/Stack";
import { absolute, personRef, personSchema } from "@/lib/seo";
import { serverAddress } from "@/lib/minecraft";
import { site, stack } from "@/lib/site";

export default async function Home() {
  const t = await getTranslations();
  const locale = await getLocale();
  const { hidden, contacts } = await getSettings();
  return (
    <>
      <JsonLd
        data={{
          "@graph": [
            personSchema(
              t("meta.jobTitle"),
              t("meta.description"),
              stack.flatMap((g) => g.items),
              contacts,
            ),
            {
              "@type": "WebSite",
              "@id": absolute("/#website"),
              name: site.name,
              url: absolute(`/${locale}`),
              inLanguage: locale,
              description: t("meta.description"),
              author: personRef,
            },
          ],
        }}
      />
      <Hero />
      {!hidden.includes("about") && <About />}
      {!hidden.includes("projects") && <Projects />}
      {!hidden.includes("activity") && <Activity />}
      {!hidden.includes("stack") && <Stack />}
      {serverAddress && !hidden.includes("minecraft") && <Minecraft />}
      {!hidden.includes("blog") && <LatestPosts />}
      {!hidden.includes("terminal") && (
        <EditorWindow id="terminal" title={t("nav.terminal")}>
          <Terminal
            contacts={contacts}
            projects={(await getProjects()).map((p) => ({
              slug: p.slug,
              title: p.title,
              href: p.caseStudy
                ? "/" + locale + "/projects/" + p.slug
                : p.url || (p.repo ? "https://github.com/" + p.repo : "/" + locale),
            }))}
          />
        </EditorWindow>
      )}
      {!hidden.includes("contact") && <Contact />}
    </>
  );
}
