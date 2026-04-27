import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Abacus Bloom",
  description: "A kid-friendly abacus practice platform with voice-guided mental math.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell grain">{children}</div>
      </body>
    </html>
  );
}
