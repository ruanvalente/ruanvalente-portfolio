import { PortfolioHome } from "@/components/shared/portfolio-home";
import { getHomeSeoMetadata } from "@/lib/published-seo";

export function generateMetadata() {
  return getHomeSeoMetadata("en");
}

export default function Home() {
  return <PortfolioHome lang="en" />;
}
