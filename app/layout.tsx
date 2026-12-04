import type { Metadata } from "next";
import { Creepster, JetBrains_Mono } from "next/font/google";
import { Flashlight } from "@/components/Flashlight";
import { LightSwitch } from "@/components/LightSwitch";
import { THEME_BOOT_SCRIPT } from "@/components/theme-boot";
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

/** Things that died on the web, written where only the flashlight finds them. */
const EPITAPHS = [
  { text: "GeoCities 1994–2009", x: 8, y: 18 },
  { text: "Google Reader 2005–2013", x: 62, y: 30 },
  { text: "del.icio.us", x: 30, y: 52 },
  { text: "Vine 2013–2017", x: 82, y: 58 },
  { text: "gemnasium.com †2018", x: 14, y: 76 },
  { text: "Travis CI .org †2021", x: 52, y: 84 },
  { text: "404", x: 40, y: 12 },
  { text: "Google+ 2011–2019", x: 72, y: 8 },
  { text: "here lies your docs link", x: 4, y: 40 },
  { text: "410 Gone", x: 88, y: 36 },
  { text: "Flash 1996–2020", x: 24, y: 92 },
  { text: "ECONNREFUSED", x: 66, y: 70 },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="day"
      suppressHydrationWarning
      className={`${creepster.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <div className="sky" aria-hidden="true">
          <div className="moon" />
          <div className="fog high" />
          <div className="fog low" />
          <div className="epitaphs">
            {EPITAPHS.map((e) => (
              <span key={e.text} style={{ left: `${e.x}%`, top: `${e.y}%` }}>
                {e.text}
              </span>
            ))}
          </div>
          <div className="darkness" />
        </div>
        <Flashlight />
        {children}
        <LightSwitch />
      </body>
    </html>
  );
}
