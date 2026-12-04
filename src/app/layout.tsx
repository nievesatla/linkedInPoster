import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LinkedIn Poster",
  description: "Signal-driven LinkedIn post manager",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">
        <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          <a href="/" className="font-semibold text-linkedin text-lg">LinkedIn Poster</a>
          <div className="flex items-center gap-4">
            <a href="/drafts" className="text-sm text-gray-500 hover:text-gray-900">Drafts</a>
            <a href="/settings" className="text-sm text-gray-500 hover:text-gray-900">Settings</a>
          </div>
        </nav>
        <main className="max-w-3xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
