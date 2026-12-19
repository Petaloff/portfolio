// Default entries, used until projects are edited in the admin panel (then they
// live in Redis). `caseStudy: true` means the project has its own page: either
// content/projects/<slug>.<locale>.mdx files or a `story` written in the admin.
// A project can belong to several categories, e.g. a Discord bot with a web dashboard
export type ProjectCategory = "discord" | "minecraft" | "web";

export type Project = {
  slug: string;
  categories: ProjectCategory[];
  title: string;
  summary: { ru: string; en: string };
  tags: string[];
  year: number;
  media?: { id: string; video: boolean };
  repo?: string; // "owner/name" on GitHub, used for live stars
  modrinth?: string; // Modrinth project slug, used for live downloads
  url?: string;
  caseStudy?: boolean;
  story?: { ru: string; en: string }; // plain text case study, paragraphs split by blank lines
};

export const sorter: Project = {
  slug: "petasorter",
  title: "PetaSorter",
  categories: ["minecraft"],
  tags: ["Fabric", "Kotlin", "Minecraft 26.3"],
  repo: "Petaloff/PetaSorter",
  year: 2026,
  summary: {
    ru: "Сделал мод для своего мира в Minecraft. Воронки сортируют предметы из водяного канала, а заполнители укладывают их в шалкеры.",
    en: "I made this mod for my survival world. Hoppers sort items from a water stream and loaders pack them into shulker boxes.",
  },
  url: "https://github.com/Petaloff/PetaSorter/releases/latest",
  caseStudy: true,
  story: {
    ru: "Поставь сортирующую воронку на дно водяного канала и задай фильтр. Например, если выбрать железо, воронка заберёт железные слитки, а золото проплывёт дальше. Направление выхода задаёшь сам.\n\nУ базовой воронки девять ячеек фильтра. У незеритовой их 64, и за один раз она передаёт целый стак. В моде есть и другие блоки, включая автокрафтер и заполнитель шалкеров.\n\nЭто был эксперимент с ИИ. Я поставил задачу, а весь код мода сгенерировала нейросеть. Первый вариант занял около 30 минут.",
    en: "Place a sorting hopper in the floor of a water channel and set its filter. If you choose iron, the hopper collects iron ingots and lets gold float past. You choose the output direction.\n\nThe basic hopper has nine filter slots. The netherite tier has 64 and moves a full stack at once. The mod also adds an autocrafter and a shulker box loader.\n\nI built this as an AI experiment. I described the task and AI generated all the code. The first version took about 30 minutes.",
  },
};

// The live CMS still points to a removed Modrinth listing. Keep unrelated
// projects and subsequent edits to this project, including custom stories.
export function publicProject(p: Project): Project {
  if (p.repo?.toLowerCase() !== sorter.repo?.toLowerCase() || p.url !== "https://modrinth.com/mod/petasorter") return p;
  return {
    ...p,
    url: sorter.url,
    modrinth: undefined,
    caseStudy: true,
    story: p.story ?? sorter.story,
    tags: p.tags.join(",") === "Mod,Fabric,Storage" ? sorter.tags : p.tags,
    summary: {
      ru:
        p.summary.ru.startsWith("Простой мод целиком написанный ИИ.") && p.summary.ru.endsWith("за 30 минут.")
          ? sorter.summary.ru
          : p.summary.ru,
      en:
        p.summary.en.startsWith("A simple mod entirely written by AI.") && p.summary.en.endsWith("in 30 minutes.")
          ? sorter.summary.en
          : p.summary.en,
    },
  };
}

export const projects: Project[] = [
  sorter,
  {
    slug: "portfolio",
    categories: ["web"],
    title: "Portfolio",
    summary: {
      ru: "Этот сайт: Next.js 16, React Three Fiber, GSAP и воксели.",
      en: "This site: Next.js 16, React Three Fiber, GSAP and voxels.",
    },
    tags: ["Next.js", "Three.js", "GSAP"],
    year: 2026,
    repo: "Petaloff/portfolio",
  },
];
