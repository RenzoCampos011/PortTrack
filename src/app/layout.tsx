import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PortTrack — Logística Portuaria Inteligente",
  description:
    "Plataforma SaaS de logística portuaria. Sube tus PDFs de BL, extrae datos con IA y monitorea tus envíos en tiempo real.",
  keywords: ["logística", "portuaria", "BL", "tracking", "shipping", "IA"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} h-full antialiased dark`}>
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-200">
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
