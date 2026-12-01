import type { Metadata } from "next";
import "./globals.css";
import "./violet.css";

export const metadata: Metadata = {
  title: "PlanGani — Plans worth showing up for",
  description: "Create and share elegant social invites in seconds."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
