import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Join CrewConnect", template: "%s · CrewConnect" },
  description: "Set up your CrewConnect professional profile: vertical, role, skills, equipment and languages.",
  applicationName: "CrewConnect",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7c3aed" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#step-title" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">Skip to form</a>
        {children}
      </body>
    </html>
  );
}
