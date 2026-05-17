import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { EndpointProvider } from "@/components/endpoint-provider";
import { QueryProvider } from "@/components/query-provider";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Floci UI — local AWS resources",
  description:
    "A beautiful, fast browser client for Floci — the free open-source local AWS emulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        {/*
          Runtime config injection — only the bundled nginx container actually
          serves this file (rendered from env at start). In dev / static
          hosting without nginx the script 404s harmlessly and the app falls
          back to localStorage / built-in defaults.
        */}
        <script src="/_floci/config.js" async />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <ThemeProvider>
          <EndpointProvider>
            <QueryProvider>
              <AppShell>{children}</AppShell>
              <Toaster richColors closeButton position="top-center" />
            </QueryProvider>
          </EndpointProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
