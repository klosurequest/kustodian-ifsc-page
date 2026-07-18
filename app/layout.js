import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

// metadataBase makes every page's relative canonical (e.g. /ifsc/HDFC0000001)
// resolve to THIS deployment's domain. Without it Next falls back to localhost,
// which would emit a wrong/cross-domain canonical and get the pages de-indexed.
export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://kustodian.life"),
  title: "Kustodian — Continuity",
  description: "Keep your financial records accurate. Detect changes across your accounts.",
  icons: { icon: "/favicon.png" },
  // Set GOOGLE_SITE_VERIFICATION in Vercel env to the token Search Console gives
  // you → renders the verification <meta> with no code change, just a redeploy.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="font-sans min-h-screen">{children}</body>
    </html>
  );
}
