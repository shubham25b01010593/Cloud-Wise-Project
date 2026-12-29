import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "CloudWise — ABES Cloud Service-Model & Cost Advisor",
  description: "Cloud Hackathon 2026 Problem 2",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen">
        <nav className="bg-slate-900 text-white px-6 py-4 flex flex-wrap justify-between items-center shadow">
          <Link href="/" className="text-xl font-bold tracking-tight">
            CloudWise <span className="text-sky-400 text-sm font-normal">ABES Cloud Advisor</span>
          </Link>
          <div className="flex gap-6 text-sm font-medium">
            <Link href="/" className="hover:text-sky-300">Simulator</Link>
            <Link href="/compare" className="hover:text-sky-300">Compare Scenarios</Link>
            <Link href="/how-we-decide" className="hover:text-sky-300">How We Decide</Link>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}
