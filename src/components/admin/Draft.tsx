"use client";
import { previewPost } from "@/app/[locale]/admin/preview";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { button } from "./ui";
import type { AdminState } from "@/app/[locale]/admin/actions";

type Values = [string, string][];
function values(form: HTMLFormElement): Values {
  return [...new FormData(form)].flatMap(([k, v]) =>
    typeof v === "string" && k !== "original" && !k.startsWith("$ACTION") ? [[k, v] as [string, string]] : [],
  );
}
export function Draft({ id, state }: { id: string; state: AdminState }) {
  const ref = useRef<HTMLDivElement>(null);
  const [article, setArticle] = useState<ReactNode>(null);
  const [snapshot, setSnapshot] = useState<Values | null>(null);
  const [note, setNote] = useState("");
  const key = "portfolio:draft:" + id;
  const dialog = useRef<HTMLDialogElement>(null);
  const [media, setMedia] = useState<{ src: string; video: boolean } | null>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const save = () => {
      try {
        localStorage.setItem(key, JSON.stringify(values(form)));
        setNote("Черновик сохранён в этом браузере. Файлы нужно выбрать заново.");
      } catch {
        setNote("Не удалось сохранить черновик в браузере.");
      }
    };
    form.addEventListener("input", save);
    return () => form.removeEventListener("input", save);
  }, [key]);
  useEffect(() => {
    if (state?.ok) {
      try {
        localStorage.removeItem(key);
        const timer = window.setTimeout(() => setNote(""), 0);
        return () => clearTimeout(timer);
      } catch {}
    }
  }, [state, key]);
  function recover() {
    const form = ref.current?.closest("form");
    if (!form) return;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        setNote("Для этой формы нет черновика.");
        return;
      }
      const draft = JSON.parse(raw) as Values;
      if (!confirm("Подставить сохранённый черновик вместо текущих полей?")) return;
      for (const el of Array.from(form.elements)) {
        if (
          !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) ||
          !el.name ||
          el.type === "hidden" ||
          el.type === "file"
        )
          continue;
        const saved = draft.filter(([name]) => name === el.name);
        if (el instanceof HTMLInputElement && el.type === "checkbox")
          el.checked = saved.some(([, value]) => value === el.value);
        else if (saved.length) el.value = saved[0][1];
      }
      setNote("Черновик восстановлен. Проверь поля перед сохранением.");
    } catch {
      setNote("Не удалось прочитать черновик.");
    }
  }
  function preview() {
    const form = ref.current?.closest("form");
    if (!form) return;
    const fields = values(form);
    setSnapshot(fields);
    const body = fields.find(([k]) => k === "body")?.[1];
    if (body) {
      setArticle("Загрузка…");
      void previewPost(body)
        .then(setArticle)
        .catch(() => setArticle("Не удалось показать пост. Проверь разметку и повтори."));
    }
    const file = new FormData(form).get("media");
    if (file instanceof File && file.size)
      setMedia({ src: URL.createObjectURL(file), video: file.type.startsWith("video/") });
    dialog.current?.showModal();
  }
  return (
    <div ref={ref} className="flex flex-wrap items-center gap-3 md:col-span-2">
      <button type="button" className={button} onClick={preview}>
        Предпросмотр
      </button>
      <button type="button" className={button} onClick={recover}>
        Вернуть черновик
      </button>
      <span role="status" className="text-xs text-muted">
        {note}
      </span>
      <dialog
        ref={dialog}
        onClose={() => {
          if (media) URL.revokeObjectURL(media.src);
          setMedia(null);
        }}
        data-lenis-prevent=""
        aria-label="Предпросмотр"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(94vw,46rem)] overscroll-contain border border-line bg-surface px-6 pb-6 text-fg backdrop:bg-black/70"
      >
        <div className="sticky top-0 mb-4 flex items-center justify-between bg-surface py-4">
          <b>Предпросмотр</b>
          <button type="button" className={button} onClick={() => dialog.current?.close()}>
            Закрыть
          </button>
        </div>
        {media &&
          (media.video ? (
            <video src={media.src} controls className="max-h-72 w-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.src} alt="" className="max-h-72 w-full object-contain" />
          ))}
        {snapshot?.map(
          ([k, v], i) =>
            v && (
              <div key={i} className="mb-4">
                <span className="font-mono text-xs text-accent">{k}</span>
                {k === "body" ? (
                  article
                ) : (
                  <p className={k === "title" ? "text-3xl font-semibold" : "leading-relaxed whitespace-pre-line"}>
                    {v}
                  </p>
                )}
              </div>
            ),
        )}
      </dialog>
    </div>
  );
}
