"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { interact } from "@/app/[locale]/guestbook/actions";

export function Reactions({
  id,
  reactions,
  owner,
  signed,
  pinned,
  reply,
}: {
  id: string;
  reactions: { symbol: string; count: number; mine: boolean }[];
  owner: boolean;
  signed: boolean;
  pinned: boolean;
  reply: string;
}) {
  const en = useLocale() === "en";
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const send = (kind: "vote" | "pin" | "reply", value: string) =>
    start(async () => {
      try {
        setError(!(await interact(id, kind, value)));
      } catch {
        setError(true);
      }
    });
  return (
    <div className="mt-3 font-mono text-xs">
      <div className="flex flex-wrap gap-2">
        {reactions.map((r) => (
          <button
            type="button"
            className="border border-line px-3 py-2 text-muted enabled:hover:border-accent aria-pressed:border-accent aria-pressed:text-accent"
            key={r.symbol}
            aria-pressed={r.mine}
            disabled={!signed || pending}
            title={signed ? r.symbol : en ? "Sign in to react" : "Войди, чтобы оставить реакцию"}
            onClick={() => send("vote", r.mine ? "" : r.symbol)}
          >
            {r.symbol} {r.count}
          </button>
        ))}
        {owner && (
          <button type="button" disabled={pending} onClick={() => send("pin", pinned ? "no" : "yes")}>
            {pinned ? (en ? "Unpin" : "Открепить") : en ? "Pin" : "Закрепить"}
          </button>
        )}
      </div>
      {reply && (
        <blockquote className="mt-4 border-l-2 border-accent bg-bg p-3 text-sm">
          <b className="text-accent">Petaloff</b>
          <p className="mt-1 whitespace-pre-line">{reply}</p>
        </blockquote>
      )}
      {owner && (
        <details className="mt-3">
          <summary className="cursor-pointer text-accent">{en ? "Owner reply" : "Ответ владельца"}</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send("reply", String(new FormData(e.currentTarget).get("reply")));
            }}
          >
            <textarea
              name="reply"
              aria-label={en ? "Reply" : "Ответ"}
              maxLength={280}
              defaultValue={reply}
              className="my-2 w-full border border-line p-2"
            />
            <button disabled={pending} className="border border-line p-2">
              {en ? "Save reply" : "Сохранить ответ"}
            </button>
            {reply && (
              <button type="button" disabled={pending} onClick={() => send("reply", "")} className="p-2">
                {en ? "Remove reply" : "Убрать ответ"}
              </button>
            )}
          </form>
        </details>
      )}
      {error && (
        <p role="alert">
          {en ? "Could not save. Refresh and retry." : "Не удалось сохранить. Обнови страницу и повтори."}
        </p>
      )}
    </div>
  );
}
