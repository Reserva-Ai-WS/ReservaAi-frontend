export type Role = "WEG" | "SENAI" | "MANAGEMENT" | "ADMIN";

export interface Usuario {
    id: string;
    registration: string;
    name: string;
    email: string;
    role: Role;
    createdAt: string;
    ativo: boolean;
}

export interface NovoUsuario {
    name: string;
    registration: string;
    email: string;
    role: Role | "";
    password: string;
}

export interface AtualizarUsuario {
    name: string;
    registration: string;
    email: string;
    role: Role;
    ativo: boolean;
}
