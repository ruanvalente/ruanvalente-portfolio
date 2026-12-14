import rawProjects from "@/content/projects.json";
import { parseProjectCatalog } from "./project-catalog";

const projects = parseProjectCatalog(rawProjects);

export function readPublishedProjects() {
  return projects;
}
