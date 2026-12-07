import { expect, test } from "@playwright/test";
import { entrar, preencherLogin, USUARIOS } from "./apoio";

test.describe("Autenticação", () => {
    test("redireciona para o login quando não há sessão", async ({ page }) => {
        await page.goto("/minhas-reservas");

        await expect(page).toHaveURL(/\/login/);
        await expect(page.locator("#username")).toBeVisible();
    });

    test("mostra erro com senha inválida e continua no login", async ({ page }) => {
        await preencherLogin(page, USUARIOS.senai, "senha-errada");

        await expect(page.getByText("Não foi possível entrar! Email ou senha inválidos.")).toBeVisible();
        await expect(page).toHaveURL(/\/login/);
    });

    test("entra com um usuário válido e sai pelo Logout", async ({ page }) => {
        await entrar(page, USUARIOS.senai);
        await expect(page.getByRole("link", { name: "Minhas Reservas" })).toBeVisible();

        await page.getByRole("button", { name: /logout/i }).click();

        await expect(page).toHaveURL(/\/login/);
        await page.goto("/");
        await expect(page).toHaveURL(/\/login/);
    });
});
