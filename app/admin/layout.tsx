import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Painel do portfólio",
  description: null,
  keywords: null,
  robots: { index: false, follow: false },
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return children;
}
