import type { Metadata } from "next";
import { Creepster, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const creepster = Creepster({
  variable: "--font-creepster",
  weight: "400",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Link Necromancer",
  description:
    "Your README is a graveyard. Find dead links and raise them from the Wayback Machine.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${creepster.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="sky" aria-hidden="true">
          <div className="moon" />
          <div className="fog high" />
          <div className="fog low" />
        </div>
        {children}
      </body>
    </html>
  );
}
