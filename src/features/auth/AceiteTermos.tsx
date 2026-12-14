"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { cn } from "@/lib/utils";
import {
    ATUALIZADO_EM,
    POLITICA_DE_PRIVACIDADE,
    TERMOS_DE_USO,
    VERSAO_TERMOS,
    foiAceito,
    observarAceites,
    registrarAceite,
    type DocumentoTermos,
    type SecaoTermo,
} from "./termos";

export function useAceiteTermos() {
    const uso = useSyncExternalStore(observarAceites, () => foiAceito("uso"), () => false);
    const privacidade = useSyncExternalStore(observarAceites, () => foiAceito("privacidade"), () => false);
    return { uso, privacidade, ambos: uso && privacidade };
}

const DOCUMENTOS: Record<DocumentoTermos, { titulo: string; secoes: SecaoTermo[] }> = {
    uso: { titulo: "Termos de Uso", secoes: TERMOS_DE_USO },
    privacidade: { titulo: "Política de Privacidade", secoes: POLITICA_DE_PRIVACIDADE },
};

const INTERVALO_ENTRE_POPUPS = 350;

type AceiteTermosProps = {
    destacar?: boolean;
};

export function AceiteTermos({ destacar = false }: AceiteTermosProps) {
    const { uso, privacidade, ambos } = useAceiteTermos();
    const [aberto, setAberto] = useState<DocumentoTermos | null>(null);
    const proximo = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(proximo.current), []);

    function clicarBolinha() {
        if (ambos) return;
        setAberto(uso ? "privacidade" : "uso");
    }

    function aceitar(documento: DocumentoTermos) {
        registrarAceite(documento, true);
        setAberto(null);

        const falta: DocumentoTermos | null =
            documento === "uso" && !privacidade ? "privacidade" : documento === "privacidade" && !uso ? "uso" : null;
        if (falta) {
            window.clearTimeout(proximo.current);
            proximo.current = window.setTimeout(() => setAberto(falta), INTERVALO_ENTRE_POPUPS);
        }
    }

    function recusar(documento: DocumentoTermos) {
        registrarAceite(documento, false);
        setAberto(null);
    }

    return (
        <>
            <div
                className={cn(
                    "flex items-start gap-3 rounded-lg transition-shadow",
                    destacar && !ambos && "aceite-alerta ring-2 ring-[#C0392B]/60 ring-offset-4"
                )}
            >
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={ambos}
                    aria-label="Aceitar os Termos de Uso e a Política de Privacidade"
                    data-aceito={ambos}
                    onClick={clicarBolinha}
                    className={cn(
                        "mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors",
                        ambos ? "border-[#1f9d55] bg-[#1f9d55] text-white" : "border-[#272477] bg-white text-transparent hover:bg-[#eef0fa]",
                    )}
                >
                    <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                </button>

                <p className="text-sm leading-6 text-[#151520]">
                    Li e aceito os{" "}
                    <LinkTermo aceito={uso} onClick={() => setAberto("uso")}>Termos de Uso</LinkTermo>
                    {" "}e a{" "}
                    <LinkTermo aceito={privacidade} onClick={() => setAberto("privacidade")}>Política de Privacidade</LinkTermo>.
                </p>
            </div>

            {(Object.keys(DOCUMENTOS) as DocumentoTermos[]).map((documento) => (
                <ModalBase
                    key={documento}
                    aberto={aberto === documento}
                    onFechar={() => setAberto(null)}
                    titulo={DOCUMENTOS[documento].titulo}
                    subtitulo={`Versão ${VERSAO_TERMOS} · atualizado em ${ATUALIZADO_EM}`}
                    tamanho="grande"
                >
                    <TextoTermo secoes={DOCUMENTOS[documento].secoes} />

                    <RodapeModal
                        tamanho="grande"
                        textoCancelar="Recusar"
                        textoConfirmar="Aceito"
                        onCancelar={() => recusar(documento)}
                        onConfirmar={() => aceitar(documento)}
                        className="mt-8 sm:mt-8"
                    />
                </ModalBase>
            ))}
        </>
    );
}

function LinkTermo({ aceito, onClick, children }: { aceito: boolean; onClick: () => void; children: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0000A5] underline underline-offset-2 hover:opacity-80"
        >
            {children}
            {aceito && <Check aria-label="aceito" className="size-3.5 text-[#1f9d55]" strokeWidth={3} />}
        </button>
    );
}

function TextoTermo({ secoes }: { secoes: SecaoTermo[] }) {
    return (
        <div className="space-y-6 text-[15px] leading-6 text-[#171721]">
            {secoes.map((secao) => (
                <section key={secao.titulo} className="space-y-2">
                    <h3 className="text-[17px] font-bold text-[#080b59]">{secao.titulo}</h3>
                    {secao.paragrafos?.map((texto) => <p key={texto}>{texto}</p>)}
                    {secao.itens && (
                        <ul className="list-disc space-y-1 pl-5 marker:text-[#073780]">
                            {secao.itens.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                    )}
                </section>
            ))}
        </div>
    );
}
