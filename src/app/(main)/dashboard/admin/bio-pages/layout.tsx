import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin Bio Pages" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
