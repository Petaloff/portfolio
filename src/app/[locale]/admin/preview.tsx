"use server";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { requireOwner } from "@/lib/admin/guard";
import { useMDXComponents } from "@/mdx-components";

export async function previewPost(body: string) {
  await requireOwner();
  if (typeof body !== "string" || body.length > 100000) return <p>Текст должен быть короче 100 000 символов.</p>;
  const { default: Content } = await evaluate(body, { ...runtime, format: "md", useMDXComponents });
  return (
    <article className="prose-mdx">
      <Content />
    </article>
  );
}
