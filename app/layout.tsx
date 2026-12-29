import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ritik — Developer & Creative Technologist",
  description: "The portfolio of Ritik, a backend developer building thoughtful digital experiences.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
