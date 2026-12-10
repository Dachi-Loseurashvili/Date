import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import styles from "@/components/film/film.module.css";
import { background } from "@/components/film/timeline";

export const metadata: Metadata = {
  title: "For Ninutsi",
  description: "A little film for Ninutsi, from Dachi.",
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export const viewport: Viewport = {
  themeColor: background,
  width: "device-width",
  initialScale: 1,
};

export default function FilmLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={styles.document}>{children}</body>
    </html>
  );
}
