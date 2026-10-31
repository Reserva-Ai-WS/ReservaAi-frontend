"use client";

import { useEffect, useRef, useState } from "react";
import type { ProblemDetails } from "@/lib/problem";
import type { Role, Usuario } from "./types";
import { ROTULO_ROLE } from "./utils";

import { Info, CircleX } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

// Adjust to wherever the project stores the JWT (context, zustand, cookie...)
const getToken = () => (typeof window !== "undefined" ? localStorage.getItem("token") ?? "" : "");

function fallbackMessage(status: number): string {
    if (status === 400 || status === 409) return "Não foi possível remover este usuário.";
    if (status === 401 || status === 403) return "Você não tem permissão para remover usuários.";
    return "Não foi possível concluir a remoção. Tente novamente.";
}

export async function removeUser(email: Usuario["email"]): Promise<void> {
    const res = await fetch(`/api/usuarios?email=${encodeURIComponent(email)}`, { method: "DELETE" });

    // 200 OK or 204 No Content = success (CA-02)
    if (res.status === 200 || res.status === 204) return;


    // Error in RFC 7807 format (CA-03): the reason comes from `detail`
    let problem: ProblemDetails | null = null;
    try {
        problem = (await res.json()) as ProblemDetails;
    } catch {
        /* empty or non-JSON body */
    }
    throw new Error(problem?.detail ?? problem?.title ?? fallbackMessage(res.status));
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** "Ana Paula Souza" → "AP" (first and last word of the name) */
function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (parts[0][0] + last).toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
    /** Selected user. `null` = modal closed. */
    user: Usuario | null;
    /** Logged-in user's id (blocks self-deletion — RN-20). */
    loggedUserId: Usuario["id"];
    /** Logged-in user's role (RN-01: administrators only). */
    loggedUserRole: Role;
    /** Closes the modal (Cancel, X, ESC, backdrop click, after success). */
    onClose: () => void;
    /** After a successful removal: remove the row from the list and fire the Toast. */
    onRemoved: (user: Usuario) => void;
}

export default function ModalRemoverUsuario({
                                                user,
                                                loggedUserId,
                                                loggedUserRole,
                                                onClose,
                                                onRemoved,
                                            }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isOpen = user !== null;
    const isAdmin = loggedUserRole === "ADMIN";
    const isSelf = user !== null && user.email === loggedUserId;
    const blocked = !isAdmin || isSelf;

    // Opens/closes the native <dialog> (focus trap and ESC come for free)
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (isOpen && !dialog.open) {
            setError(null);
            setLoading(false);
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    // ESC: cancels without any request (CA-04). Does not close while submitting.
    const handleCancel = (e: React.SyntheticEvent) => {
        e.preventDefault();
        if (!loading) onClose();
    };

    // Clicking the dark backdrop also closes
    const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
        if (e.target === dialogRef.current && !loading) onClose();
    };

    const confirm = async () => {
        if (!user || blocked || loading) return;
        setLoading(true);
        setError(null);
        try {
            await removeUser(user.email);
            onRemoved(user);
            onClose();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erro inesperado.");
            setLoading(false);
        }
    };

    const focusRing =
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1a5fd0]";

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="mru-title"
            aria-describedby="mru-notice"
            onCancel={handleCancel}
            onClick={handleBackdropClick}
            className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34.5rem,calc(100vw-2rem))] rounded-[22px] border-0 bg-white p-0 text-[#111] shadow-[0_24px_60px_rgba(8,20,50,0.3)] backdrop:bg-black/10 backdrop:backdrop-blur-xs sm:rounded-[28px]"
        >
            {user && (
                <div className="relative flex flex-col gap-4 px-5 pb-6 pt-9 sm:gap-5 sm:px-[2.9rem] sm:pb-[2.9rem] sm:pt-11">
                    {/* Close (X) */}
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Fechar formulário"
                        className="absolute right-6 cursor-pointer disabled:cursor-not-allowed top-6 flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX
                            className="h-[30px] w-[30px]"
                            strokeWidth={2.4}
                        />
                    </button>

                    {/* Header */}
                    <header className="mb-1">
                        <h2 id="mru-title" className="text-[1.6rem] font-bold leading-tight tracking-tight text-[#0a0a5c] sm:text-[2rem]">
                            Remover usuário
                        </h2>
                        <p className="mt-2 text-[1.05rem]">Administrador - Usuários</p>
                    </header>

                    {/* User card */}
                    <div className="flex items-center gap-4 rounded-2xl bg-[#f5f6f8] px-4 py-3.5 sm:px-[1.4rem] sm:py-4">
            <span
                aria-hidden="true"
                className="grid h-[3.4rem] w-[3.4rem] flex-none place-items-center rounded-full bg-[#06065a] text-[1.3rem] font-medium text-white sm:h-[4.2rem] sm:w-[4.2rem] sm:text-[1.6rem]"
            >
              {initials(user.name)}
            </span>
                        <div className="min-w-0">
                            <p className="break-words text-xl font-medium">{user.name}</p>
                            <p className="mt-0.5 break-words text-sm text-[#8a8f9c]">
                                {user.registration} - {user.email} - {ROTULO_ROLE[user.role]}
                            </p>
                        </div>
                    </div>

                    {/* Notice */}
                    <div id="mru-notice" className="flex items-start gap-3 rounded-xl bg-[#e8ecf8] px-[1.1rem] py-4 text-sm">
                        <Info className="mt-[1px] h-[17px] w-[17px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                        <div className="flex flex-col gap-1">
                            <p>O usuário perde o acesso ao sistema.</p>
                            <p>Todas as reservas deste usuário também serão removidas.</p>
                        </div>
                    </div>

                    {/* Errors */}
                    {isSelf && <ErrorMessage>Você não pode remover a sua própria conta.</ErrorMessage>}
                    {!isAdmin && <ErrorMessage>Somente administradores podem remover usuários.</ErrorMessage>}
                    {error && <ErrorMessage>{error}</ErrorMessage>}

                    {/* Actions */}
                    <footer className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className={`min-h-[3.2rem] cursor-pointer rounded-[10px] border border-[#00307a] bg-white px-4 text-[1.1rem] font-semibold text-[#0a0a5c] hover:bg-[#f5f6f8] disabled:cursor-not-allowed disabled:opacity-55 ${focusRing}`}
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={confirm}
                            disabled={blocked || loading}
                            aria-busy={loading}
                            className={`order-first min-h-[3.2rem] cursor-pointer rounded-[10px] border border-[#00307a] bg-[#00307a] px-4 text-[1.1rem] font-semibold text-white hover:bg-[#00255e] disabled:cursor-not-allowed disabled:opacity-55 sm:order-none ${focusRing}`}
                        >
                            {loading ? "Removendo…" : "Remover"}
                        </button>
                    </footer>
                </div>
            )}
        </dialog>
    );
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
    return (
        <p role="alert" className="rounded-xl bg-[#fdecea] px-4 py-3 text-sm leading-snug text-[#b3261e]">
            {children}
        </p>
    );
}