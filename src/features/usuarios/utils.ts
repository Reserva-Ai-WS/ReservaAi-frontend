import type { ProblemDetails } from "@/lib/problem";
import type { NovoUsuario, Role } from "./types";

export const ROTULO_ROLE: Record<Role, string> = {
    WEG: "Funcionário WEG",
    SENAI: "Orientador SENAI",
    MANAGEMENT: "Gestor",
    ADMIN: "Administrador",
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
    if (!v.password) erros.password = "Informe a senha provisória.";
    return erros;
}

const CAMPO_DO_BACK: Record<string, CampoUsuario> = {
    name: "name",
    registration: "registration",
    email: "email",
    role: "role",
    passwordHash: "password",
};

export function errosDoProblema(p: ProblemDetails): ErrosUsuario {
    const erros: ErrosUsuario = {};
    for (const e of p.errors ?? []) {
        const campo = CAMPO_DO_BACK[e.field];
        if (campo && !erros[campo]) erros[campo] = e.message;
    }
    return erros;
}