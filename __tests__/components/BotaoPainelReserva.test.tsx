/**
 * Testes para src/components/BotaoPainelReserva.tsx:
 * - Texto e classe do botÃ£o e o diÃ¡logo sÃ³ aparece apÃ³s o clique
 * - Cada combinaÃ§Ã£o tipo Ã— funÃ§Ã£o abre o diÃ¡logo correto com as props certas
 * - tipoInicial do dispositivo vem de tipoDoNome(itemNome)
 * - Lista de salas e sala inicial da nova reserva de sala
 * - onCreated/onRemoved dos diÃ¡logos de sala atualizam a pÃ¡gina
 * - Fechar o diÃ¡logo pelo onOpenChange esconde o conteÃºdo
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockRefresh = jest.fn();

const mockReservaDispositivo = jest.fn();
const mockCadastroDispositivo = jest.fn();
const mockEditarDispositivo = jest.fn();
const mockRemoverDispositivo = jest.fn();
const mockReservaSala = jest.fn();
const mockCadastroSala = jest.fn();
const mockAlterarSala = jest.fn();
const mockRemoverSala = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("@/features/reservas/ModalNovaReservaDispositivo", () => ({
    ModalNovaReservaDispositivo: (props: Record<string, unknown>) => {
        mockReservaDispositivo(props);
        return props.open ? <MockDialogo nome="reserva-dispositivo" props={props} /> : null;
    },
}));

jest.mock("@/features/dispositivos/CadastroDispositivoDialog", () => ({
    CadastroDispositivoDialog: (props: Record<string, unknown>) => {
        mockCadastroDispositivo(props);
        return props.open ? <MockDialogo nome="cadastro-dispositivo" props={props} /> : null;
    },
}));

jest.mock("@/features/dispositivos/EditarDispositivosDialog", () => ({
    EditarDispositivosDialog: (props: Record<string, unknown>) => {
        mockEditarDispositivo(props);
        return props.open ? <MockDialogo nome="editar-dispositivo" props={props} /> : null;
    },
}));

jest.mock("@/features/dispositivos/RemoverDispositivoDialog", () => ({
    RemoverDispositivosDialog: (props: Record<string, unknown>) => {
        mockRemoverDispositivo(props);
        return props.open ? <MockDialogo nome="remover-dispositivo" props={props} /> : null;
    },
}));

jest.mock("@/features/reservas/ModalNovaReservaSala", () => ({
    ModalNovaReservaSala: (props: Record<string, unknown>) => {
        mockReservaSala(props);
        return props.open ? <MockDialogo nome="reserva-sala" props={props} /> : null;
    },
}));

jest.mock("@/features/salas/CadastroSalaDialog", () => ({
    CadastroSalaDialog: (props: Record<string, unknown>) => {
        mockCadastroSala(props);
        return props.open ? <MockDialogo nome="cadastro-sala" props={props} /> : null;
    },
}));

jest.mock("@/features/salas/ModalAlterarSala", () => ({
    ModalAlterarSala: (props: Record<string, unknown>) => {
        mockAlterarSala(props);
        return props.open ? <MockDialogo nome="alterar-sala" props={props} /> : null;
    },
}));

jest.mock("@/features/salas/RemoverSalaDialog", () => ({
    RemoverSalaDialog: (props: Record<string, unknown>) => {
        mockRemoverSala(props);
        return props.open ? <MockDialogo nome="remover-sala" props={props} /> : null;
    },
}));

/**
 * DiÃ¡logo mÃ­nimo: expÃµe o nome do diÃ¡logo como conteÃºdo e botÃµes para
 * fechar e para disparar os callbacks de criaÃ§Ã£o/remoÃ§Ã£o, quando existirem.
 */
function MockDialogo({ nome, props }: { nome: string; props: Record<string, unknown> }) {
    const onOpenChange = props.onOpenChange as (open: boolean) => void;
    const onCreated = props.onCreated as (() => void) | undefined;
    const onRemoved = props.onRemoved as (() => void) | undefined;

    return (
        <div role="dialog">
            <p>{nome}</p>
            <button type="button" onClick={() => onOpenChange(false)}>
                {`fechar-${nome}`}
            </button>
            {onCreated && (
                <button type="button" onClick={onCreated}>
                    {`criado-${nome}`}
                </button>
            )}
            {onRemoved && (
                <button type="button" onClick={onRemoved}>
                    {`removido-${nome}`}
                </button>
            )}
        </div>
    );
}

import { BotaoPainelReserva } from "@/components/BotaoPainelReserva";
import type { SalaOpcao } from "@/features/reservas/novaReserva";

type Props = React.ComponentProps<typeof BotaoPainelReserva>;

const salas: SalaOpcao[] = [
    { id: "s1", nome: "Sala A" },
    { id: "s2", nome: "Sala B" },
];

function renderizar(over: Partial<Props> = {}) {
    return render(
        <BotaoPainelReserva
            texto={over.texto ?? "Nova Reserva"}
            tipo={over.tipo ?? "sala"}
            funcao={over.funcao ?? "reservar"}
            role={over.role ?? "WEG"}
            className={over.className ?? "classe-do-botao"}
            itemId={over.itemId}
            itemNome={over.itemNome}
            salas={over.salas}
        />
    );
}

function propsFinais(rec: jest.Mock) {
    return rec.mock.calls[rec.mock.calls.length - 1][0] as Record<string, unknown>;
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. BOTÃƒO
// ===========================================================================
describe("BotaoPainelReserva â€” BotÃ£o", () => {
    it("mostra o texto recebido com a classe recebida", () => {
        renderizar({ texto: "Cadastrar nova sala", className: "minha-classe" });

        const botao = screen.getByRole("button", { name: "Cadastrar nova sala" });
        expect(botao).toHaveClass("minha-classe");
    });

    it("mantÃ©m o diÃ¡logo fechado atÃ© o clique", () => {
        renderizar();

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(propsFinais(mockReservaSala)).toMatchObject({ open: false });
    });

    it("abre o diÃ¡logo ao clicar no botÃ£o", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("reserva-sala");
        expect(propsFinais(mockReservaSala)).toMatchObject({ open: true });
    });

    it("fecha o diÃ¡logo pelo onOpenChange", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));
        await user.click(screen.getByRole("button", { name: "fechar-reserva-sala" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(propsFinais(mockReservaSala)).toMatchObject({ open: false });
    });
});

// ===========================================================================
// 2. DISPOSITIVOS
// ===========================================================================
describe("BotaoPainelReserva â€” Dispositivos", () => {
    it("abre a nova reserva de dispositivo com o tipo vindo do nome", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "dispositivo",
            funcao: "reservar",
            itemNome: "Tablet Galaxy",
        });

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("reserva-dispositivo");
        expect(propsFinais(mockReservaDispositivo)).toEqual(
            expect.objectContaining({ open: true, tipoInicial: "TABLET" })
        );
        expect(propsFinais(mockReservaDispositivo).onOpenChange).toEqual(
            expect.any(Function)
        );
    });

    it.each([
        ["Notebook Dell", "NOTEBOOK"],
        ["Fone de Ouvido", "HEADPHONE"],
        ["Headset WEG", "HEADPHONE"],
        ["Tablet", "TABLET"],
        ["Item sem tipo", undefined],
    ])("deduz o tipo de %s como %s", (nome, esperado) => {
        renderizar({
            tipo: "dispositivo",
            funcao: "reservar",
            itemNome: nome,
        });

        expect(propsFinais(mockReservaDispositivo).tipoInicial).toBe(esperado);
    });

    it("abre o cadastro de dispositivo com o perfil", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "dispositivo", funcao: "cadastrar", role: "WEG" });

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("cadastro-dispositivo");
        expect(propsFinais(mockCadastroDispositivo)).toEqual(
            expect.objectContaining({ open: true, role: "WEG" })
        );
    });

    it("abre a ediÃ§Ã£o de dispositivo com o perfil", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "dispositivo", funcao: "editar", role: "MANAGEMENT" });

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("editar-dispositivo");
        expect(propsFinais(mockEditarDispositivo)).toEqual(
            expect.objectContaining({ open: true, role: "MANAGEMENT" })
        );
    });

    it("abre a remoÃ§Ã£o de dispositivo com o perfil", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "dispositivo",
            funcao: "remover",
            role: "MANAGEMENT",
            texto: "Remover tablets",
        });

        await user.click(screen.getByRole("button", { name: "Remover tablets" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("remover-dispositivo");
        expect(propsFinais(mockRemoverDispositivo)).toEqual(
            expect.objectContaining({ open: true, role: "MANAGEMENT" })
        );
    });

    it("nÃ£o abre nenhum diÃ¡logo de sala em aÃ§Ãµes de dispositivo", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "dispositivo", funcao: "cadastrar" });

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(mockReservaSala).not.toHaveBeenCalled();
        expect(mockCadastroSala).not.toHaveBeenCalled();
        expect(mockAlterarSala).not.toHaveBeenCalled();
        expect(mockRemoverSala).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 3. SALAS
// ===========================================================================
describe("BotaoPainelReserva â€” Salas", () => {
    it("passa a lista de salas e a sala inicial para a nova reserva", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "sala",
            funcao: "reservar",
            itemId: "s2",
            salas,
        });

        await user.click(screen.getByRole("button", { name: "Nova Reserva" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("reserva-sala");
        expect(propsFinais(mockReservaSala)).toEqual(
            expect.objectContaining({ open: true, salas, salaInicialId: "s2" })
        );
    });

    it("usa lista vazia quando as salas nÃ£o sÃ£o informadas", () => {
        renderizar({ tipo: "sala", funcao: "reservar" });

        expect(propsFinais(mockReservaSala).salas).toEqual([]);
    });

    it("abre o cadastro de sala com perfil e callback de criaÃ§Ã£o", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "sala",
            funcao: "cadastrar",
            role: "WEG",
            texto: "Cadastrar nova sala",
        });

        await user.click(screen.getByRole("button", { name: "Cadastrar nova sala" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("cadastro-sala");
        expect(propsFinais(mockCadastroSala)).toEqual(
            expect.objectContaining({ open: true, role: "WEG" })
        );
        expect(propsFinais(mockCadastroSala).onCreated).toEqual(expect.any(Function));
    });

    it("abre a alteraÃ§Ã£o de sala com o perfil", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "sala",
            funcao: "editar",
            role: "WEG",
            texto: "Editar sala",
        });

        await user.click(screen.getByRole("button", { name: "Editar sala" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("alterar-sala");
        expect(propsFinais(mockAlterarSala)).toEqual(
            expect.objectContaining({ open: true, role: "WEG" })
        );
    });

    it("abre a remoÃ§Ã£o de sala com perfil e callback de remoÃ§Ã£o", async () => {
        const user = userEvent.setup();
        renderizar({
            tipo: "sala",
            funcao: "remover",
            role: "WEG",
            texto: "Remover sala",
        });

        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("remover-sala");
        expect(propsFinais(mockRemoverSala)).toEqual(
            expect.objectContaining({ open: true, role: "WEG" })
        );
        expect(propsFinais(mockRemoverSala).onRemoved).toEqual(expect.any(Function));
    });

    it("nÃ£o abre nenhum diÃ¡logo de dispositivo em aÃ§Ãµes de sala", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "sala", funcao: "remover", texto: "Remover sala" });

        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        expect(mockReservaDispositivo).not.toHaveBeenCalled();
        expect(mockCadastroDispositivo).not.toHaveBeenCalled();
        expect(mockEditarDispositivo).not.toHaveBeenCalled();
        expect(mockRemoverDispositivo).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 4. ATUALIZAÃ‡ÃƒO DA PÃGINA
// ===========================================================================
describe("BotaoPainelReserva â€” AtualizaÃ§Ã£o", () => {
    it("atualiza a pÃ¡gina ao criar uma sala", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "sala", funcao: "cadastrar", texto: "Cadastrar nova sala" });

        await user.click(screen.getByRole("button", { name: "Cadastrar nova sala" }));
        await user.click(screen.getByRole("button", { name: "criado-cadastro-sala" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it("atualiza a pÃ¡gina ao remover uma sala", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "sala", funcao: "remover", texto: "Remover sala" });

        await user.click(screen.getByRole("button", { name: "Remover sala" }));
        await user.click(screen.getByRole("button", { name: "removido-remover-sala" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it("nÃ£o atualiza a pÃ¡gina sem confirmaÃ§Ã£o", async () => {
        const user = userEvent.setup();
        renderizar({ tipo: "sala", funcao: "remover", texto: "Remover sala" });

        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        expect(mockRefresh).not.toHaveBeenCalled();
    });
});

