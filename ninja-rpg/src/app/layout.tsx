import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ninja RPG - MMORPG",
  description: "Um mundo de ninjas, jutsus e aventuras te aguarda!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-br" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" 
          rel="stylesheet" 
        />
        <link 
          href="https://fonts.googleapis.com/css2?family=Spline+Sans:wght@400;500;600;700;800&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* SSE Client: integra notificações em tempo real */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function(){
            try {
              var es = new EventSource('/api/notifications/events');
              es.onmessage = function(e){ console.debug('[SSE] message', e.data); };
              es.addEventListener('ready', function(e){ console.debug('[SSE] ready', e.data); });
              es.addEventListener('heartbeat', function(e){ /* noop */ });
            } catch(err) { console.warn('SSE init failed', err); }
          })();
        `}} />
        {children}
      </body>
    </html>
  );
}
