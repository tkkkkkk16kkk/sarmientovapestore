import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const NAME = "Sarmiento Vapers Store";

export const metadata: Metadata = {
  title: { default: NAME, template: `%s | ${NAME}` },
  description: "Tu tienda de confianza.",
  openGraph: {
    title: NAME,
    description: "Tu tienda de confianza.",
    siteName: NAME,
    locale: "es_AR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={sora.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}