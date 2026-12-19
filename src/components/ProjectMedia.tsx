import type { Project } from "../../content/projects";

export function ProjectMedia({ project }: { project: Project }) {
  if (!project.media) return null;
  const src = "/api/media/" + project.media.id;
  if (project.media.video)
    return (
      <video
        controls
        playsInline
        preload="metadata"
        aria-label={project.title}
        src={src}
        className="relative z-10 max-h-96 w-full bg-black"
      />
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" src={src} className="max-h-96 w-full object-contain" alt={project.title} />;
}
