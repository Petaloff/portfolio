import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
export default async function NotFound() {
  const en = (await getLocale()) === "en";
  return (
    <section className="mx-auto flex min-h-[85dvh] max-w-3xl flex-col items-center justify-center px-5 pt-20 text-center">
      <div aria-hidden className="flex gap-3 font-mono text-red-400">
        ♥ ♥ ♥ ♡ ♡
      </div>
      <p className="my-7 font-mono text-8xl font-black tracking-tighter text-accent [text-shadow:5px_5px_var(--line)]">
        404
      </p>
      <h1 className="text-4xl font-semibold tracking-tight">
        {en ? "You fell out of the world" : "Ты выпал за границу мира"}
      </h1>
      <p className="mt-4 text-muted">
        {en ? "This page is missing. Your progress is safe." : "Такой страницы нет. Твой прогресс в сохранности."}
      </p>
      <Link
        href="/"
        className="mt-8 border-b-4 border-black/40 bg-accent px-9 py-3 font-mono font-semibold text-bg hover:bg-fg"
      >
        {en ? "Respawn" : "Возродиться"}
      </Link>
    </section>
  );
}
