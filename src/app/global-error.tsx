"use client";

import "./globals.css";
import { ConteudoErroGlobal, type ErroGlobalProps } from "@/components/layout/ConteudoErroGlobal";

export default function ErroGlobal(props: ErroGlobalProps) {
    return (
        <html lang="pt-BR">
            <body>
                <ConteudoErroGlobal {...props} />
            </body>
        </html>
    );
}
