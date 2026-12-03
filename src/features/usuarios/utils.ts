import { ApiError, type ProblemDetails } from "@/lib/problem";
import type { NovoUsuario, Role, Usuario } from "./types";

export const ROTULO_ROLE: Record<Role, string> = {
    ADMIN: "Administrador",
    SENAI: "Docente",
    WEG: "Funcionário WEG",
    MANAGEMENT: "Gestor SENAI",
};

export const ROLES = Object.keys(ROTULO_ROLE) as Role[];

export type CampoUsuario = keyof NovoUsuario;
export type ErrosUsuario = Partial<Record<CampoUsuario, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validar(v: NovoUsuario): ErrosUsuario {
    const erros: ErrosUsuario = {};
    if (!v.name.trim()) erros.name = "Informe o nome completo.";
    if (!v.registration.trim()) erros.registration = "Informe o número de cadastro.";
    else if (!/^\d{5}$/.test(v.registration.trim())) erros.registration = "O número de cadastro deve ter 5 dígitos.";
    if (!v.role) erros.role = "Selecione um perfil.";
    if (!v.email.trim()) erros.email = "Informe o e-mail.";
    else if (!EMAIL.test(v.email.trim())) erros.email = "Informe um e-mail válido.";
    return erros;
}

const CAMPO_DO_BACK: Record<string, CampoUsuario> = {
    name: "name",
    registration: "registration",
    email: "email",
    role: "role",
};

export function errosDoProblema(p: ProblemDetails): ErrosUsuario {
    const erros: ErrosUsuario = {};
    for (const e of p.errors ?? []) {
        const campo = CAMPO_DO_BACK[e.field];
        if (campo && !erros[campo]) erros[campo] = e.message;
    }
    return erros;
}

const normalizarEmail = (email: string) => email.trim().toLowerCase();

export function validarUnicidade(
    v: Pick<NovoUsuario, "email" | "registration">,
    usuarios: Usuario[],
    idAtual?: Usuario["id"],
): ErrosUsuario {
    const erros: ErrosUsuario = {};
    const outros = usuarios.filter((u) => u.id !== idAtual);
    const matricula = v.registration.trim();
    const email = normalizarEmail(v.email);

    if (matricula && outros.some((u) => u.registration.trim() === matricula)) {
        erros.registration = "Já existe um usuário com esta matrícula.";
    }
    if (email && outros.some((u) => normalizarEmail(u.email) === email)) {
        erros.email = "Já existe um usuário com este e-mail.";
    }
    return erros;
}

export function errosDoConflito(e: ApiError): ErrosUsuario {
    if (e.status !== 409) return {};
    const texto = e.message.toLowerCase();
    if (texto.includes("matr") || texto.includes("registration")) return { registration: e.message };
    if (texto.includes("mail")) return { email: e.message };
    return {};
}
