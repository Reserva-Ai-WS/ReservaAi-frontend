
import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Poppins } from "next/font/google";
import "./globals.css";

import { cn } from "@/lib/utils";
import React from "react";
import { Providers } from "@/app/providers";
import { SplashGate, SplashScript } from "@/components/layout/splash";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-sans",
});

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

const poppins = Poppins({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-poppins",
});

export const metadata: Metadata = {
    title: "Reserva Aí!",
    description: "Reserva de salas e dispositivos – WEG e SENAI",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="pt-BR"
            className={cn(
                "h-full",
                "antialiased",
                geistSans.variable,
                geistMono.variable,
                inter.variable,
                poppins.variable
            )}
            suppressHydrationWarning
        >
        <body className="min-h-full flex flex-col font-sans antialiased bg-white text-[#151520]">
        <SplashScript />

        <Providers>
            <SplashGate>{children}</SplashGate>
        </Providers>
        </body>
        </html>
    );
}
