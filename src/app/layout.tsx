import type { Metadata } from 'next';
import '@fontsource/ibm-plex-sans-thai/300.css';
import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/500.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import '@fontsource/ibm-plex-sans-thai/700.css';
import './globals.css';
import { StudioProvider } from '@/lib/studioContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'ห้องเรียนสื่อการสอนออนไลน์ — สังคมศึกษา หน้าที่พลเมือง และประวัติศาสตร์',
  description:
    'แพลตฟอร์มสื่อการสอนสไตล์ Soft Minimalist รวมวิดีโอบทเรียนและสไลด์โต้ตอบ วิชาหน้าที่พลเมือง วิชาสังคมศึกษา และวิชาประวัติศาสตร์ พร้อมค้นหาด่วน Ctrl+K',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link
          rel="icon"
          type="image/svg+xml"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%234F46E5'/%3E%3Cpath d='M25 21l20 11-20 11V21z' fill='%23ffffff'/%3E%3C/svg%3E"
        />
      </head>
      <body className="font-sans antialiased">
        <StudioProvider>
          <AppShell>{children}</AppShell>
        </StudioProvider>
      </body>
    </html>
  );
}
