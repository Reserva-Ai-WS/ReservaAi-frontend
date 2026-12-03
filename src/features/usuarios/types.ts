export type Role = "WEG" | "SENAI" | "MANAGEMENT" | "ADMIN";

export interface Usuario {
    id: string;
    registration: string;
    name: string;
    email: string;
    role: Role;
    createdAt: string;
}

export interface NovoUsuario {
    name: string;
    registration: string;
    email: string;
    role: Role | "";
}

export interface AtualizarUsuario {
    name: string;
    registration: string;
    email: string;
    role: Role;
}
