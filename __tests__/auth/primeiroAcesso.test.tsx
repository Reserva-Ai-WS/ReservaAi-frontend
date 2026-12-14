/**
 * Primeiro acesso (senha provisória):
 * - Login recebe 428 -> troca o formulário de login pelo de nova senha
 * - Validações aparecem embaixo de cada campo
 * - Só a nova senha é enviada ao back; sucesso redireciona para a home
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("next/link", () => ({
    __esModule: true,
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>{children}</a>
    ),
}));

import { LoginForm } from "@/features/auth/LoginForm";
import { validarNovaSenha } from "@/features/auth/ResetPasswordForm";
import { registrarAceite } from "@/features/auth/termos";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const res = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
    jest.clearAllMocks();
    registrarAceite("uso", true);
    registrarAceite("privacidade", true);
});

async function loginProvisorio(user: ReturnType<typeof userEvent.setup>) {
    mockFetch.mockResolvedValueOnce(res(428));
    await user.type(screen.getByLabelText(/Identificação de Usuário ou E-mail/), "10001");
    await user.type(screen.getByLabelText("Senha:"), "Prov1234abcd");
    await user.click(screen.getByRole("button", { name: "Acessar" }));
    await screen.findByRole("button", { name: "Redefinir Senha" });
}

describe("validarNovaSenha", () => {
    it("exige os dois campos", () => {
        expect(validarNovaSenha("", "", "x")).toEqual({ senha: "Informe a nova senha.", repita: "Repita a nova senha." });
    });
    it("valida tamanho, igualdade e diferença da provisória", () => {
        expect(validarNovaSenha("123", "123", "x").senha).toMatch(/pelo menos 6/);
        expect(validarNovaSenha("abcdef", "abcdeg", "x").repita).toMatch(/não conferem/);
        expect(validarNovaSenha("abcdef", "abcdef", "abcdef").senha).toMatch(/diferente/);
        expect(validarNovaSenha("abcdef", "abcdef", "x")).toEqual({});
    });
});

describe("fluxo de primeiro acesso", () => {
    it("troca o login pelo formulário de nova senha ao receber 428", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        expect(screen.queryByLabelText("Senha:")).not.toBeInTheDocument();
        expect(screen.getByLabelText("Nova Senha:")).toBeInTheDocument();
        expect(screen.getByLabelText("Repita a Senha:")).toBeInTheDocument();
    });

    it("mostra erros embaixo dos campos e não chama o back", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        await user.click(screen.getByRole("button", { name: "Redefinir Senha" }));
        expect(await screen.findByText("Informe a nova senha.")).toBeInTheDocument();
        expect(screen.getByText("Repita a nova senha.")).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("erro quando as senhas não conferem", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        await user.type(screen.getByLabelText("Nova Senha:"), "novaSenha1");
        await user.type(screen.getByLabelText("Repita a Senha:"), "outraSenha");
        await user.click(screen.getByRole("button", { name: "Redefinir Senha" }));
        expect(await screen.findByText("As senhas não conferem.")).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("envia só a nova senha e redireciona no sucesso", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        mockFetch.mockResolvedValueOnce(res(200, { ok: true }));
        await user.type(screen.getByLabelText("Nova Senha:"), "novaSenha1");
        await user.type(screen.getByLabelText("Repita a Senha:"), "novaSenha1");
        await user.click(screen.getByRole("button", { name: "Redefinir Senha" }));

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/"));
        expect(mockRefresh).toHaveBeenCalled();
        const [url, init] = mockFetch.mock.calls[1];
        expect(url).toBe("/api/auth/first-access");
        expect(JSON.parse(init.body)).toEqual({
            username: "10001",
            temporaryPassword: "Prov1234abcd",
            newPassword: "novaSenha1",
        });
    });

    it("mostra a mensagem do back (400) no campo da nova senha", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        mockFetch.mockResolvedValueOnce(res(400, { error: "A nova senha não pode ser a provisória" }));
        await user.type(screen.getByLabelText("Nova Senha:"), "novaSenha1");
        await user.type(screen.getByLabelText("Repita a Senha:"), "novaSenha1");
        await user.click(screen.getByRole("button", { name: "Redefinir Senha" }));
        expect(await screen.findByText("A nova senha não pode ser a provisória")).toBeInTheDocument();
        expect(mockPush).not.toHaveBeenCalled();
    });

    it("voltar retorna ao formulário de login", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await loginProvisorio(user);
        await user.click(screen.getByRole("button", { name: "Voltar para o login" }));
        expect(screen.getByLabelText("Senha:")).toBeInTheDocument();
    });
});
