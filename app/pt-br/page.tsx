import { PortfolioHome } from "@/components/shared/portfolio-home";
import { getHomeSeoMetadata } from "@/lib/published-seo";

export function generateMetadata() {
  return getHomeSeoMetadata("pt-BR");
}

export default function PortugueseHome() {
  return <PortfolioHome lang="pt-BR" />;
}
