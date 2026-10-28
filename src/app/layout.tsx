import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SabbaticalGenie",
    template: "%s · SabbaticalGenie",
  },
  description:
    "Fixed-term cover for extended leave. Employers find interim talent by coverage window; candidates find cover roles that fit their availability.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
