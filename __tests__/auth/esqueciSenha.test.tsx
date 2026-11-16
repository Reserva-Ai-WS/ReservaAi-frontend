/**
 * "Esqueceu sua senha?": e-mail -> código -> nova senha (formulário de redefinição)
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("next/link", () => ({
    __esModule: true,
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>{children}</a>
    ),
}));

import { LoginForm } from "@/features/auth/LoginForm";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;
const res = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => jest.clearAllMocks());

async function abrir(user: ReturnType<typeof userEvent.setup>) {
    render(<LoginForm />);
    await user.click(screen.getByText("Esqueceu sua senha?"));
}

async function atéCodigo(user: ReturnType<typeof userEvent.setup>) {
    await abrir(user);
    mockFetch.mockResolvedValueOnce(res(200));
    await user.type(screen.getByLabelText("Identificação de Usuário ou E-mail:"), "maria@senai.com.br");
    await user.click(screen.getByRole("button", { name: "Enviar código" }));
    await screen.findByLabelText("Código:");
}

describe("recuperação de senha", () => {
    it("mostra erro embaixo do campo se o e-mail estiver vazio", async () => {
        const user = userEvent.setup();
        await abrir(user);
        await user.click(screen.getByRole("button", { name: "Enviar código" }));
        expect(await screen.findByText("Informe o e-mail ou a identificação de usuário.")).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("pede o código e avança para a etapa do código", async () => {
        const user = userEvent.setup();
        await atéCodigo(user);
        const [url, init] = mockFetch.mock.calls[0];
        expect(url).toBe("/api/auth/forgot-password");
        expect(JSON.parse(init.body)).toEqual({ username: "maria@senai.com.br" });
    });

    it("valida o formato do código e mostra erro do back", async () => {
        const user = userEvent.setup();
        await atéCodigo(user);
        await user.click(screen.getByRole("button", { name: "Confirmar código" }));
        expect(await screen.findByText("Digite o código de 6 números.")).toBeInTheDocument();

        mockFetch.mockResolvedValueOnce(res(400, { error: "Código inválido ou expirado." }));
        await user.type(screen.getByLabelText("Código:"), "123456");
        await user.click(screen.getByRole("button", { name: "Confirmar código" }));
        expect(await screen.findByText("Código inválido ou expirado.")).toBeInTheDocument();
    });

    it("com o código certo abre o formulário de nova senha e conclui", async () => {
        const user = userEvent.setup();
        await atéCodigo(user);

        mockFetch.mockResolvedValueOnce(res(200));
        await user.type(screen.getByLabelText("Código:"), "123456");
        await user.click(screen.getByRole("button", { name: "Confirmar código" }));
        await screen.findByLabelText("Nova Senha:");

        mockFetch.mockResolvedValueOnce(res(200));
        await user.type(screen.getByLabelText("Nova Senha:"), "novaSenha1");
        await user.type(screen.getByLabelText("Repita a Senha:"), "novaSenha1");
        await user.click(screen.getByRole("button", { name: "Redefinir Senha" }));

        await waitFor(() => expect(screen.getByLabelText("Senha:")).toBeInTheDocument());
        const [url, init] = mockFetch.mock.calls[2];
        expect(url).toBe("/api/auth/forgot-password/reset");
        expect(JSON.parse(init.body)).toEqual({
            username: "maria@senai.com.br", code: "123456", newPassword: "novaSenha1",
        });
    });

    it("voltar retorna ao login", async () => {
        const user = userEvent.setup();
        await abrir(user);
        await user.click(screen.getByRole("button", { name: "Voltar para o login" }));
        expect(screen.getByLabelText("Senha:")).toBeInTheDocument();
    });
});
