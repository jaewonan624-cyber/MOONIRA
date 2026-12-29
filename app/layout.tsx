import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MOONORA | 오늘의 마음을 읽는 시간",
  description: "AI와 함께 살펴보는 나만의 타로 리딩. 연애, 재회, 일과 금전, 인간관계까지.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}