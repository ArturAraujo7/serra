import type { Metadata } from 'next';
import { Playfair_Display, DM_Mono } from 'next/font/google';
import './globals.css';

const playfairDisplay = Playfair_Display({ 
  subsets: ['latin'],
  variable: '--font-playfair',
});

const dmMono = DM_Mono({ 
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-dm-mono',
});

export const metadata: Metadata = {
  title: 'Serra - Jogo de Cartas',
  description: 'O Jogo Serra de Cartas Online',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={`${playfairDisplay.variable} ${dmMono.variable} antialiased font-sans`}>
        {children}
      </body>
    </html>
  );
}
