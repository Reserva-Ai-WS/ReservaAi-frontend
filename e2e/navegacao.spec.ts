import { expect, test } from "@playwright/test";
import { entrar, USUARIOS } from "./apoio";

test.describe("Navegação por perfil", () => {
    test("administrador vai direto para a tela de usuários", async ({ page }) => {
        await entrar(page, USUARIOS.admin);

        await expect(page).toHaveURL(/\/usuarios/);
        await expect(page.getByText("Usuários", { exact: true }).first()).toBeVisible();
    });

    test("perfil SENAI não vê o menu de gerenciar reservas", async ({ page }) => {
        await entrar(page, USUARIOS.senai);

        await expect(page.getByRole("link", { name: "Minhas Reservas" })).toBeVisible();
        await expect(page.getByRole("link", { name: "Gerenciar Reservas" })).toHaveCount(0);
    });

    test("perfil WEG abre a tela de aprovação de reservas", async ({ page }) => {
        await entrar(page, USUARIOS.weg);

        await page.getByRole("link", { name: "Gerenciar Reservas" }).click();

        await expect(page).toHaveURL(/\/aprovacoes/);
    });

    test("usuário abre a lista das próprias reservas", async ({ page }) => {
        await entrar(page, USUARIOS.senai);

        await page.getByRole("link", { name: "Minhas Reservas" }).click();

        await expect(page).toHaveURL(/\/minhas-reservas/);
        await expect(page.getByText("Minhas Reservas", { exact: true }).first()).toBeVisible();
    });

    test("página inexistente mostra o erro 404", async ({ page }) => {
        await entrar(page, USUARIOS.senai);

        await page.goto("/pagina-que-nao-existe");

        await expect(page.getByText("Opa! Essa sala não está na agenda")).toBeVisible();
    });
});
