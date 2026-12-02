import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

import React from "react";
import { Providers } from "@/app/providers";
import { SplashGate, SplashScript } from "@/components/layout/splash";

const poppins = Poppins({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-poppins",
});

export const metadata: Metadata = {
    title: "Reserva Aí!",
    description: "Reserva de salas e dispositivos – WEG e SENAI",
    icons: {
        icon: [
            {
                media: '(prefers-color-scheme: light)',
                url: '/images/favicon-dark.png',
                href: '/images/favicon-dark.png',
            },
            {
                media: '(prefers-color-scheme: dark)',
                url: '/images/favicon-ligth.png',
                href: '/images/favicon-ligth.png',
            },
        ],
    },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="pt-BR"
            className="h-full antialiased"
            suppressHydrationWarning
        >
            <body className={`${poppins.className} min-h-full flex flex-col font-sans antialiased bg-white text-[#151520]`}>
                <SplashScript />

                <Providers>
                    <SplashGate>{children}</SplashGate>
                </Providers>
            </body>
        </html>
    );
}
