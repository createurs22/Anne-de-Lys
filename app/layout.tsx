import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const lora = localFont({
  src: [
    { path: "./fonts/Lora-Variable.ttf", style: "normal" },
    { path: "./fonts/Lora-Italic-Variable.ttf", style: "italic" },
  ],
  variable: "--font-lora",
});

const poppins = localFont({
  src: [
    { path: "./fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
  ],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Anne de Lys — votre conseillère literie",
  description:
    "Anne de Lys, conseillère literie IA : elle vous aide à choisir, trouve le meilleur prix, organise la livraison et suit le SAV.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${lora.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
