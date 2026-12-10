import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Warm Yourself",
  description: "A little place to pause and warm yourself by the fire.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
