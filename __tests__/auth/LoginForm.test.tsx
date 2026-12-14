/**
 * Testes para src/features/auth/LoginForm.tsx:
 * - Rótulos, campos obrigatórios, botão e link de recuperação
 * - Alternância entre mostrar e ocultar a senha
 * - Envio: POST /api/auth/login com o corpo do formulário
 * - Sucesso: redireciona para a home e atualiza a página
 * - Falha: toast de erro e nenhum redirecionamento
 * - Termos: sem aceitar os Termos de Uso e a Política de Privacidade não entra
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("next/link", () => ({
    __esModule: true,
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

import { LoginForm } from "@/features/auth/LoginForm";
import { registrarAceite } from "@/features/auth/termos";
import { toast } from "sonner";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

function resposta(ok: boolean) {
    return { ok, status: ok ? 200 : 401 };
}

beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(resposta(true));
    registrarAceite("uso", true);
    registrarAceite("privacidade", true);
});

async function preencher(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText(/Identificação de Usuário ou E-mail/), "maria");
    await user.type(screen.getByLabelText("Senha:"), "segredo");
}

// ===========================================================================
// 1. RENDERIZAÇÃO
// ===========================================================================
describe("LoginForm — Renderização", () => {
    it("mostra os campos, o botão e o link", () => {
        render(<LoginForm />);

        const usuario = screen.getByLabelText(/Identificação de Usuário ou E-mail/);
        expect(usuario).toBeRequired();
        expect(usuario).toHaveAttribute("name", "username");
        expect(usuario).toHaveAttribute("placeholder", "Digite aqui...");

        const senha = screen.getByLabelText("Senha:");
        expect(senha).toBeRequired();
        expect(senha).toHaveAttribute("name", "password");
        expect(senha).toHaveAttribute("type", "password");

        expect(screen.getByRole("button", { name: "Acessar" })).toBeInTheDocument();
        expect(
            screen.getByText("Esqueceu sua senha?").closest("a")
        ).toHaveAttribute("href", "");
    });
});

// ===========================================================================
// 2. MOSTRAR/OCULTAR SENHA
// ===========================================================================
describe("LoginForm — Mostrar senha", () => {
    it("alterna o tipo do campo e o rótulo do botão", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);

        expect(screen.getByLabelText("Senha:")).toHaveAttribute("type", "password");
        expect(screen.getByRole("button", { name: "Mostrar senha" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("type", "text");
        expect(screen.getByRole("button", { name: "Ocultar senha" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Ocultar senha" }));
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("type", "password");
    });

    it("preserva o valor digitado ao alternar a visibilidade", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);

        await user.type(screen.getByLabelText("Senha:"), "segredo");
        await user.click(screen.getByRole("button", { name: "Mostrar senha" }));

        expect(screen.getByLabelText("Senha:")).toHaveValue("segredo");
    });
});

// ===========================================================================
// 3. ENVIO
// ===========================================================================
describe("LoginForm — Envio", () => {
    it("envia as credenciais e redireciona em caso de sucesso", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);

        await preencher(user);
        await user.click(screen.getByRole("button", { name: "Acessar" }));

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/"));
        expect(mockFetch).toHaveBeenCalledWith("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({ username: "maria", password: "segredo" }),
        });
        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(toast.error).not.toHaveBeenCalled();
    });

    it("mostra erro e não redireciona quando as credenciais são inválidas", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(resposta(false));
        render(<LoginForm />);

        await preencher(user);
        await user.click(screen.getByRole("button", { name: "Acessar" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith(
                "Não foi possível entrar! Email ou senha inválidos."
            )
        );
        expect(mockPush).not.toHaveBeenCalled();
        expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("exige o preenchimento dos dois campos", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);

        await user.click(screen.getByRole("button", { name: "Acessar" }));

        expect(mockFetch).not.toHaveBeenCalled();
        expect(screen.getByLabelText(/Identificação de Usuário ou E-mail/)).toBeInvalid();
        expect(screen.getByLabelText("Senha:")).toBeInvalid();
    });
});

// ===========================================================================
// 4. TERMOS
// ===========================================================================
describe("LoginForm — Termos", () => {
    it("mostra a bolinha marcada quando os dois termos já foram aceitos", () => {
        render(<LoginForm />);

        expect(screen.getByRole("checkbox", { name: /Aceitar os Termos de Uso/ })).toHaveAttribute("aria-checked", "true");
    });

    it("não entra sem aceitar os termos e avisa o usuário", async () => {
        registrarAceite("uso", false);
        registrarAceite("privacidade", false);
        const user = userEvent.setup();
        render(<LoginForm />);

        expect(screen.getByRole("checkbox", { name: /Aceitar os Termos de Uso/ })).toHaveAttribute("aria-checked", "false");

        await preencher(user);
        await user.click(screen.getByRole("button", { name: "Acessar" }));

        expect(mockFetch).not.toHaveBeenCalled();
        expect(toast.error).toHaveBeenCalledWith("Para entrar, aceite os Termos de Uso e a Política de Privacidade.");
    });

    it("não entra se só um dos termos foi aceito", async () => {
        registrarAceite("privacidade", false);
        const user = userEvent.setup();
        render(<LoginForm />);

        await preencher(user);
        await user.click(screen.getByRole("button", { name: "Acessar" }));

        expect(mockFetch).not.toHaveBeenCalled();
    });
});
