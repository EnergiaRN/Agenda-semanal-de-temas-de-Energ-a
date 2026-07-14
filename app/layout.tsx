import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : "http://localhost:3000";

  return {
    title: "Agenda de Energía y Ambiente | Río Negro",
    description:
      "Tablero público de seguimiento de la agenda semanal de la Secretaría de Energía y Ambiente de Río Negro.",
    icons: { icon: "/og.png", shortcut: "/og.png" },
    openGraph: {
      title: "Agenda de Energía y Ambiente",
      description: "Seguimiento semanal · Río Negro",
      images: [{ url: `${origin}/og.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Agenda de Energía y Ambiente",
      description: "Seguimiento semanal · Río Negro",
      images: [`${origin}/og.png`],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
