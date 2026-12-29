import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clerk Buddy — Live Track Meet Clerking",
  description:
    "Live track meet clerking call board for clerks, coaches, volunteers, and parents.",
};

export const viewport: Viewport = {
  themeColor: "#0f2544",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
