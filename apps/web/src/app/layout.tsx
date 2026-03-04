import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Project Jinbao',
  description: 'Enterprise Microservices Platform',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): ReactElement {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
