import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Source_Serif_4 } from "next/font/google";
import { UserDataProvider } from "@/lib/userdata";
import { Nav } from "@/components/Nav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountButton } from "@/components/AccountButton";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: { default: "AI Field Notes", template: "%s · AI Field Notes" },
  description:
    "What engineers at AI labs are building and how they use AI tools — summarized daily — plus hands-on mini-projects and practice.",
};

// Runs before paint so the page never flashes the wrong theme.
const themeScript = `(function(){try{var t=localStorage.getItem('kb.theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <UserDataProvider>
          <a href="#main" className="sr-only">
            Skip to content
          </a>
          <header className="site-header">
            <div className="container">
              <Link href="/" className="brand">
                AI Field Notes
              </Link>
              <Nav />
              <div className="header-actions">
                <ThemeToggle />
                <AccountButton />
              </div>
            </div>
          </header>
          <main id="main" className="container">
            {children}
          </main>
          <footer className="site-footer">
            <div className="container">
              Summaries are written in our own words and always link to the original. Read the source for the full
              picture.
            </div>
          </footer>
        </UserDataProvider>
      </body>
    </html>
  );
}
