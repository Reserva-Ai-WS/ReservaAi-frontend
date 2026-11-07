/**
 * Testes para src/features/reservas/MinhasReservas.tsx:
 * - Cabeçalho, estado vazio, estado de erro e link para o calendário
 * - Lista de reservas: nome, tipo, item, quantidade, período e status
 * - Filtros por aba (Todas/Salas/Dispositivos) e por busca (sem acento)
 * - Filtro por período (Hoje, Próximos 7 dias, Este mês)
 * - Botão Cancelar Reserva apenas para pendentes/aprovadas
 * - Clique na linha ou no nome abre os detalhes
 * - Cancelamento confirmado fecha o diálogo e atualiza a página
 */
import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Reserva } from "@/features/reservas/types";

const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("next/link", () => ({
    __esModule: true,
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

jest.mock("@/hooks/usePaginacao", () => ({
    usePaginacao: (lista: unknown[]) => ({
        listaRef: { current: null },
        itens: lista,
        paginacao: { pagina: 1, porPagina: 6, total: lista.length, onChange: jest.fn() },
        voltarAoInicio: jest.fn(),
    }),
}));

jest.mock("@/features/reservas/ReservaDialogs", () => ({
    DetalhesDialog: ({
        reserva,
        onClose,
    }: {
        reserva: { nome: string } | null;
        onClose: () => void;
    }) =>
        reserva ? (
            <div role="dialog">
                <p>{`detalhe:${reserva.nome}`}</p>
                <button type="button" onClick={onClose}>
                    fechar-detalhe
                </button>
            </div>
        ) : null,
}));

jest.mock("@/features/reservas/CancelarReserva", () => ({
    CancelarReservaDialog: ({
        reserva,
        onClose,
        onCancelada,
    }: {
        reserva: { nome: string } | null;
        onClose: () => void;
        onCancelada: () => void;
    }) =>
        reserva ? (
            <div role="dialog">
                <p>{`cancelar:${reserva.nome}`}</p>
                <button type="button" onClick={onClose}>
                    fechar-cancelar
                </button>
                <button type="button" onClick={onCancelada}>
                    confirmar-cancelamento
                </button>
            </div>
        ) : null,
}));

import { MinhasReservas } from "@/features/reservas/MinhasReservas";

function reserva(over: Partial<Reserva> = {}): Reserva {
    return {
        id: "res-1",
        tipo: "SALA",
        nome: "Sala de Reunião A",
        item: "Sala de Reunião A",
        quantidade: null,
        inicio: "2026-06-15T11:00:00.000Z",
        fim: "2026-06-15T13:00:00.000Z",
        status: "PENDENTE",
        finalidade: "Treinamento",
        motivoRecusa: null,
        solicitadaEm: "2026-06-10T12:00:00.000Z",
        ...over,
    };
}

const sala = reserva();
const notebook = reserva({
    id: "note-1",
    tipo: "NOTEBOOK",
    nome: "Notebook Dell",
    item: "Notebook Dell",
    quantidade: 2,
    status: "APROVADA",
    inicio: "2026-06-16T11:00:00.000Z",
    fim: "2026-06-16T13:00:00.000Z",
});
const tablet = reserva({
    id: "tab-1",
    tipo: "TABLET",
    nome: "Tablet Galaxy",
    item: "Tablet Galaxy",
    quantidade: 1,
    status: "RECUSADA",
    inicio: "2026-06-17T11:00:00.000Z",
    fim: "2026-06-17T13:00:00.000Z",
});
const fone = reserva({
    id: "fone-1",
    tipo: "HEADPHONE",
    nome: "Fone de Ouvido",
    item: "Fone de Ouvido",
    quantidade: 1,
    status: "CANCELADA",
    inicio: "2026-06-18T11:00:00.000Z",
    fim: "2026-06-18T13:00:00.000Z",
});

const todas = [sala, notebook, tablet, fone];

function renderizar(reservas: Reserva[] = todas, erro: string | null = null) {
    return render(<MinhasReservas reservas={reservas} erro={erro} />);
}

function linhaDe(nome: string) {
    return screen.getByRole("button", { name: nome }).closest("li") as HTMLElement;
}

function emDias(dias: number) {
    return new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. ESTRUTURA E ESTADOS
// ===========================================================================
describe("MinhasReservas — Estrutura", () => {
    it("mostra o título e a descrição da tela", () => {
        renderizar();

        expect(screen.getByRole("heading", { name: "Minhas Reservas" })).toBeInTheDocument();
        expect(
            screen.getByText(
                "Acompanhe todas as suas reservas de salas e dispositivos."
            )
        ).toBeInTheDocument();
    });

    it("mostra o erro e esconde a paginação", () => {
        renderizar([], "Falha ao carregar suas reservas.");

        expect(screen.getByRole("alert")).toHaveTextContent(
            "Falha ao carregar suas reservas."
        );
        expect(screen.queryByRole("navigation", { name: "Paginação" })).not.toBeInTheDocument();
        expect(screen.queryByText("Você ainda não tem reservas")).not.toBeInTheDocument();
    });

    it("mostra o estado vazio com link para o calendário", () => {
        renderizar([]);

        expect(screen.getByText("Você ainda não tem reservas")).toBeInTheDocument();
        expect(
            screen.getByText(
                "Quando você solicitar uma sala ou um dispositivo, a reserva aparece aqui."
            )
        ).toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: "Ver calendário de reservas" })
        ).toHaveAttribute("href", "/");
        expect(screen.queryByRole("navigation", { name: "Paginação" })).not.toBeInTheDocument();
    });

    it("mostra a contagem na paginação quando há reservas", () => {
        renderizar();

        expect(screen.getByRole("navigation", { name: "Paginação" })).toBeInTheDocument();
        expect(screen.getByText("Mostrando 1–4 de 4 reservas")).toBeInTheDocument();
    });
});

// ===========================================================================
// 2. LISTA
// ===========================================================================
describe("MinhasReservas — Lista", () => {
    it("lista todas as reservas recebidas", () => {
        renderizar();

        expect(screen.getAllByRole("listitem")).toHaveLength(4);
        expect(screen.getByRole("button", { name: "Sala de Reunião A" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Notebook Dell" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Tablet Galaxy" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fone de Ouvido" })).toBeInTheDocument();
    });

    it("mostra o tipo de cada reserva", () => {
        renderizar();

        expect(
            within(linhaDe("Sala de Reunião A")).getAllByText("Sala")
        ).toHaveLength(1);
        expect(
            within(linhaDe("Notebook Dell")).getAllByText("Dispositivo")
        ).toHaveLength(1);
    });

    it("mostra a quantidade ou 'não aplicável'", () => {
        renderizar();

        expect(within(linhaDe("Sala de Reunião A")).getByText("(não aplicável)")).toBeInTheDocument();
        expect(within(linhaDe("Notebook Dell")).getByText("2")).toBeInTheDocument();
        expect(within(linhaDe("Notebook Dell")).getByText("unidades")).toBeInTheDocument();
        expect(within(linhaDe("Tablet Galaxy")).getByText("1")).toBeInTheDocument();
        expect(within(linhaDe("Tablet Galaxy")).getByText("unidade")).toBeInTheDocument();
    });

    it("mostra o período formatado no fuso de São Paulo", () => {
        renderizar();

        const linha = linhaDe("Sala de Reunião A");
        expect(within(linha).getByText(/15\/06\/2026 08:00/)).toBeInTheDocument();
        expect(within(linha).getByText(/até 15\/06\/2026 10:00/)).toBeInTheDocument();
    });

    it("mostra o badge de status de cada reserva", () => {
        renderizar();

        expect(within(linhaDe("Sala de Reunião A")).getByText("Pendente")).toBeInTheDocument();
        expect(within(linhaDe("Notebook Dell")).getByText("Aprovada")).toBeInTheDocument();
        expect(within(linhaDe("Tablet Galaxy")).getByText("Recusada")).toBeInTheDocument();
        expect(within(linhaDe("Fone de Ouvido")).getByText("Cancelada")).toBeInTheDocument();
    });
});

// ===========================================================================
// 3. FILTRO POR ABA
// ===========================================================================
describe("MinhasReservas — Abas", () => {
    it("mostra apenas salas na aba Salas", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Salas" }));

        expect(screen.getByRole("button", { name: "Salas" })).toHaveAttribute(
            "aria-pressed",
            "true"
        );
        expect(screen.getByRole("button", { name: "Sala de Reunião A" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Notebook Dell" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Tablet Galaxy" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Fone de Ouvido" })).not.toBeInTheDocument();
    });

    it("mostra apenas dispositivos na aba Dispositivos", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Dispositivos" }));

        expect(screen.queryByRole("button", { name: "Sala de Reunião A" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Notebook Dell" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Tablet Galaxy" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fone de Ouvido" })).toBeInTheDocument();
    });

    it("volta a mostrar tudo na aba Todas", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Salas" }));
        await user.click(screen.getByRole("button", { name: "Todas" }));

        expect(screen.getAllByRole("listitem")).toHaveLength(4);
        expect(screen.getByRole("button", { name: "Notebook Dell" })).toBeInTheDocument();
    });

    it("avisa quando nenhuma reserva passa pelo filtro", async () => {
        const user = userEvent.setup();
        renderizar([notebook]);

        await user.click(screen.getByRole("button", { name: "Salas" }));

        expect(
            screen.getByText("Nenhuma reserva encontrada com esses filtros.")
        ).toBeInTheDocument();
        expect(screen.queryByText("Você ainda não tem reservas")).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 4. BUSCA
// ===========================================================================
describe("MinhasReservas — Busca", () => {
    it("filtra pelo nome da reserva", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.type(screen.getByLabelText("Pesquisar reservas"), "Notebook");

        expect(screen.getByRole("button", { name: "Notebook Dell" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Sala de Reunião A" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Tablet Galaxy" })).not.toBeInTheDocument();
    });

    it("busca pelo status exibido", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.type(screen.getByLabelText("Pesquisar reservas"), "aprovada");

        expect(screen.getByRole("button", { name: "Notebook Dell" })).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(1);
    });

    it("ignora acentos e maiúsculas", async () => {
        const user = userEvent.setup();
        renderizar([reserva({ id: "aud-1", nome: "Auditório", item: "Auditório" })]);

        await user.type(screen.getByLabelText("Pesquisar reservas"), "AUDITORIO");

        expect(screen.getByRole("button", { name: "Auditório" })).toBeInTheDocument();
    });

    it("mostra a mensagem de busca sem resultados", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.type(screen.getByLabelText("Pesquisar reservas"), "inexistente");

        expect(
            screen.getByText("Nenhuma reserva encontrada com esses filtros.")
        ).toBeInTheDocument();
    });
});

// ===========================================================================
// 5. PERÍODO
// ===========================================================================
describe("MinhasReservas — Período", () => {
    it("filtra as reservas de hoje", async () => {
        const user = userEvent.setup();
        const hoje = reserva({
            id: "hoje",
            nome: "Reserva de hoje",
            item: "Reserva de hoje",
            inicio: new Date().toISOString(),
            fim: emDias(0),
        });
        const antiga = reserva({
            id: "antiga",
            nome: "Reserva antiga",
            item: "Reserva antiga",
            inicio: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            fim: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        });
        renderizar([hoje, antiga]);

        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "HOJE");

        expect(screen.getByRole("button", { name: "Reserva de hoje" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Reserva antiga" })).not.toBeInTheDocument();
    });

    it("filtra as reservas dos próximos 7 dias", async () => {
        const user = userEvent.setup();
        const dentro = reserva({
            id: "dentro",
            nome: "Dentro da semana",
            item: "Dentro da semana",
            inicio: emDias(3),
            fim: emDias(3),
        });
        const fora = reserva({
            id: "fora",
            nome: "Fora da semana",
            item: "Fora da semana",
            inicio: emDias(30),
            fim: emDias(30),
        });
        renderizar([dentro, fora]);

        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "7DIAS");

        expect(screen.getByRole("button", { name: "Dentro da semana" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Fora da semana" })).not.toBeInTheDocument();
    });

    it("filtra as reservas deste mês", async () => {
        const user = userEvent.setup();
        const agora = new Date();
        const desteMes = reserva({
            id: "mes",
            nome: "Deste mês",
            item: "Deste mês",
            inicio: new Date(agora.getFullYear(), agora.getMonth(), 1, 12).toISOString(),
            fim: new Date(agora.getFullYear(), agora.getMonth(), 1, 13).toISOString(),
        });
        const anoPassado = reserva({
            id: "ano-passado",
            nome: "Ano passado",
            item: "Ano passado",
            inicio: new Date(agora.getFullYear() - 1, agora.getMonth(), 15, 12).toISOString(),
            fim: new Date(agora.getFullYear() - 1, agora.getMonth(), 15, 13).toISOString(),
        });
        renderizar([desteMes, anoPassado]);

        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "MES");

        expect(screen.getByRole("button", { name: "Deste mês" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Ano passado" })).not.toBeInTheDocument();
    });

    it("volta a mostrar tudo no período padrão", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "HOJE");
        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "TODOS");

        expect(screen.getAllByRole("listitem")).toHaveLength(4);
    });
});

// ===========================================================================
// 6. CANCELAMENTO
// ===========================================================================
describe("MinhasReservas — Cancelamento", () => {
    beforeEach(() => {
        jest.useFakeTimers({
            now: new Date("2026-06-05T15:00:00Z"),
            doNotFake: [
                "setTimeout", "clearTimeout", "setInterval", "clearInterval",
                "setImmediate", "clearImmediate", "nextTick", "queueMicrotask",
                "performance", "requestAnimationFrame", "cancelAnimationFrame",
                "requestIdleCallback", "cancelIdleCallback", "hrtime",
            ],
        });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("oferece cancelar apenas para reservas pendentes ou aprovadas", () => {
        renderizar();

        expect(
            within(linhaDe("Sala de Reunião A")).getByRole("button", {
                name: "Cancelar Reserva",
            })
        ).toBeInTheDocument();
        expect(
            within(linhaDe("Notebook Dell")).getByRole("button", {
                name: "Cancelar Reserva",
            })
        ).toBeInTheDocument();
        expect(
            within(linhaDe("Tablet Galaxy")).queryByRole("button", {
                name: "Cancelar Reserva",
            })
        ).not.toBeInTheDocument();
        expect(
            within(linhaDe("Fone de Ouvido")).queryByRole("button", {
                name: "Cancelar Reserva",
            })
        ).not.toBeInTheDocument();
        expect(within(linhaDe("Tablet Galaxy")).getByText("—")).toBeInTheDocument();
    });

    it("abre o diálogo de cancelamento sem abrir os detalhes", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Sala de Reunião A")).getByRole("button", {
                name: "Cancelar Reserva",
            })
        );

        expect(screen.getByRole("dialog")).toHaveTextContent("cancelar:Sala de Reunião A");
        expect(screen.queryByText(/^detalhe:/)).not.toBeInTheDocument();
    });

    it("fecha o diálogo ao desistir do cancelamento", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Sala de Reunião A")).getByRole("button", {
                name: "Cancelar Reserva",
            })
        );
        await user.click(screen.getByRole("button", { name: "fechar-cancelar" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("atualiza a página ao confirmar o cancelamento", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Notebook Dell")).getByRole("button", {
                name: "Cancelar Reserva",
            })
        );
        await user.click(screen.getByRole("button", { name: "confirmar-cancelamento" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 7. DETALHES
// ===========================================================================
describe("MinhasReservas — Detalhes", () => {
    it("abre os detalhes ao clicar no nome", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Tablet Galaxy" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("detalhe:Tablet Galaxy");
    });

    it("abre os detalhes ao clicar na linha", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(linhaDe("Fone de Ouvido"));

        expect(screen.getByRole("dialog")).toHaveTextContent("detalhe:Fone de Ouvido");
    });

    it("fecha os detalhes pelo botão do diálogo", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Sala de Reunião A" }));
        await user.click(screen.getByRole("button", { name: "fechar-detalhe" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
