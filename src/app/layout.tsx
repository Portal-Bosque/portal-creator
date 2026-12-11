import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";

const vt323 = VT323({ variable: "--font-vt323", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Portal Creador",
  description: "Aprendé a crear videojuegos iterando, con comandos y con AI.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${vt323.variable} h-full`}>
      <body className="min-h-full flex flex-col text-xl">{children}</body>
    </html>
  );
}
