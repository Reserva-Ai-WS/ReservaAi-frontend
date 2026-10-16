import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import React from "react";
import {Providers} from "@/app/providers";
import {SplashGate, SplashScript} from "@/components/layout/splash";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["700", "600", "500", "400"]
});

export const metadata: Metadata = {
  title: "Reserva Aí!",
  description: "Reserva de salas e dispositivos – WEG e SENAI",
};

export default function RootLayout({ children} : Readonly<{ children : React.ReactNode }>) {
  return (
    <html lang="pt-br" className={poppins.className} suppressHydrationWarning={true}>
      <body className="font-sans antialiased bg-white text-[#151520] p-20">
          <SplashScript />
          <Providers>
              <SplashGate>{children}</SplashGate>
          </Providers>
      </body>
    </html>
  );
}
