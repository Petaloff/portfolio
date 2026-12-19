"use client";
import { useState, useTransition } from "react";
import { sections, type Settings } from "@/lib/settings";
import { saveSettings, restoreVersion } from "@/app/[locale]/admin/actions";
import { primary, button, field, Label, Status, useAdminForm } from "./ui";
import { Draft } from "./Draft";

export function SettingsEditor({ settings, paths }: { settings: Settings; paths: string[] }) {
  const { state, pending, onSubmit } = useAdminForm(saveSettings);
  return (
    <form className="space-y-7" onSubmit={onSubmit}>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-3">Разделы главной страницы</legend>
        {sections.map((s) => (
          <label key={s}>
            <input
              type="checkbox"
              className="accent-[var(--accent)]"
              name={"show." + s}
              defaultChecked={!settings.hidden.includes(s)}
            />{" "}
            {s}
          </label>
        ))}
      </fieldset>
      <label className="block">
        <Label hint="по одному на строку, например Telegram https://t.me/username">Контакты</Label>
        <textarea
          className={field}
          name="contacts"
          required
          rows={6}
          defaultValue={settings.contacts.map((c) => c.label + " " + c.href).join("\n")}
        />
      </label>
      <div className="grid gap-5 md:grid-cols-2">
        {(["ru", "en"] as const).map((locale) => (
          <div key={locale} className="space-y-5">
            <label className="block">
              <Label hint="Пустое поле возвращает текст из файла">Сейчас · {locale}</Label>
              <textarea
                className={field}
                name={"now." + locale}
                maxLength={10000}
                defaultValue={settings.now[locale].text}
                rows={8}
              />
            </label>
            <label className="block">
              <Label hint="ПК, периферия, IDE, ИИ и настройки">Мой сетап · {locale}</Label>
              <textarea
                className={field}
                name={"setup." + locale}
                maxLength={6000}
                defaultValue={settings.setup[locale]}
                rows={5}
              />
            </label>
          </div>
        ))}
      </div>
      <details>
        <summary className="cursor-pointer py-3 font-mono text-accent">SEO · заголовки и описания</summary>
        {paths.map((path) => (
          <details key={path} className="border-t border-line py-3">
            <summary className="cursor-pointer font-mono text-sm">/{path}</summary>
            <label>
              <Label>Заголовок</Label>
              <input
                className={field}
                name={"title." + path}
                maxLength={120}
                defaultValue={settings.seo[path]?.title}
              />
            </label>
            <label>
              <Label>Описание</Label>
              <textarea
                className={field}
                name={"description." + path}
                maxLength={320}
                defaultValue={settings.seo[path]?.description}
              />
            </label>
          </details>
        ))}
      </details>
      <Draft id="settings" state={state} />
      <button className={primary} disabled={pending}>
        Сохранить
      </button>{" "}
      <Status state={state} pending={pending} />
    </form>
  );
}

export function History({ rows }: { rows: { key: string; at: number; id: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <div>
      <p className="mb-5 text-muted">
        Последние 30 сохранений. Восстановление вернёт всю указанную группу к состоянию перед сохранением. Текущая
        версия тоже попадёт в историю.
      </p>
      {!rows.length && <p>История появится после первого сохранения.</p>}
      {error && <p role="alert">Не удалось восстановить версию. Обнови страницу.</p>}
      {rows.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4">
          <code>{r.key}</code>
          <span>{new Date(r.at).toISOString().slice(0, 19).replace("T", " ")} UTC</span>
          <button
            type="button"
            className={button}
            disabled={pending}
            onClick={() => {
              if (confirm("Восстановить " + r.key + "? Страница перезагрузится."))
                start(async () => {
                  try {
                    if ((await restoreVersion(r.id))?.ok) location.reload();
                    else setError(true);
                  } catch {
                    setError(true);
                  }
                });
            }}
          >
            Восстановить
          </button>
        </div>
      ))}
    </div>
  );
}
