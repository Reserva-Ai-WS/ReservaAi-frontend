import { expect, type Page } from "@playwright/test";

export const SENHA = process.env.E2E_PASSWORD ?? "Senha@123";

export const USUARIOS = {
    admin: process.env.E2E_ADMIN ?? "admin@reservaai.local",
    weg: process.env.E2E_WEG ?? "weg@reservaai.local",
    gestor: process.env.E2E_GESTOR ?? "gestor@reservaai.local",
    senai: process.env.E2E_SENAI ?? "senai@reservaai.local",
} as const;

export async function preencherLogin(page: Page, usuario: string, senha = SENHA) {
    await page.goto("/login");
    await page.locator("#username").fill(usuario);
    await page.locator("#password").fill(senha);
    await page.getByRole("button", { name: "Acessar" }).click();
}

export async function entrar(page: Page, usuario: string) {
    await preencherLogin(page, usuario);
    await expect(page).not.toHaveURL(/\/login/);
}
