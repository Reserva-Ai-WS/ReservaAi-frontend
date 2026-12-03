/**
 * Testes para src/features/aprovacoes/AprovacaoReservas.tsx:
 * - WEG vê duas colunas (pendentes + aprovadas); demais perfis só a fila da SENAI
 * - Contadores, cartões, badges e descrição do solicitante
 * - Filtros Todas/Salas/Dispositivos
 * - Estados vazio e de erro
 * - Botões disparam o diálogo de ação correto e conclusão atualiza a página
 * - WEG não aprova sala que ainda não passou pelo SENAI (US-16)
 */
import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReservaAprovacao } from "@/features/aprovacoes/types";

const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("@/features/aprovacoes/AcaoReservaDialog", () => ({
    AcaoReservaDialog: ({
        alvo,
        onClose,
        onConcluida,
    }: {
        alvo: { reserva: { id: string }; acao: string } | null;
        onClose: () => void;
        onConcluida: () => void;
    }) =>
        alvo ? (
            <div role="dialog">
                <p>{`${alvo.acao}:${alvo.reserva.id}`}</p>
                <button type="button" onClick={onClose}>fechar-acao</button>
                <button type="button" onClick={onConcluida}>concluir-acao</button>
            </div>
        ) : null,
}));

jest.mock("@/features/reservas/ModalAprovarReserva", () => ({
    ModalAprovarReserva: ({
        reserva,
        stage,
        onClose,
    }: {
        reserva: { id: string; roomName: string } | null;
        stage: string;
        onClose: () => void;
    }) =>
        reserva ? (
            <div role="dialog">
                <p>{`APROVAR:${reserva.id}`}</p>
                <p>{`STAGE:${stage}`}</p>
                <button type="button" onClick={onClose}>fechar-acao</button>
                <button type="button" onClick={() => { mockRefresh(); onClose(); }}>concluir-acao</button>
            </div>
        ) : null,
}));

jest.mock("@/features/reservas/ModalRecusarReserva", () => ({
    ModalRecusarReserva: ({
        reservationId,
        stage,
        onClose,
    }: {
        reservationId: string | null;
        stage: string;
        onClose: () => void;
    }) =>
        reservationId ? (
            <div role="dialog">
                <p>{`RECUSAR:${reservationId}`}</p>
                <p>{`STAGE:${stage}`}</p>
                <button type="button" onClick={onClose}>fechar-acao</button>
                <button type="button" onClick={() => { mockRefresh(); onClose(); }}>concluir-acao</button>
            </div>
        ) : null,
}));

import { AprovacaoReservas } from "@/features/aprovacoes/AprovacaoReservas";

function reserva(over: Partial<ReservaAprovacao> = {}): ReservaAprovacao {
    return {
        id: "res-1",
        tipo: "SALA",
        recurso: "Sala de Reunião A",
        quantidade: null,
        inicio: "2026-06-15T11:00:00.000Z",
        fim: "2026-06-15T13:00:00.000Z",
        solicitanteNome: "Ana Souza",
        solicitanteCargo: "Analista",
        finalidade: "Treinamento",
        preAprovadaSenai: true,
        ...over,
    };
}

const pendenteSala = reserva({ id: "sala-1" });
const pendenteNotebook = reserva({
    id: "note-1",
    tipo: "NOTEBOOK",
    recurso: "Notebook Dell",
    quantidade: 2,
    inicio: "2026-06-16T11:00:00.000Z",
    fim: "2026-06-16T13:00:00.000Z",
    preAprovadaSenai: false,
});
const aprovadaTablet = reserva({
    id: "tab-1",
    tipo: "TABLET",
    recurso: "Tablet Galaxy",
    quantidade: 1,
    preAprovadaSenai: true,
});

function renderizar(
    over: Partial<{
        role: string;
        pendentes: ReservaAprovacao[];
        aprovadas: ReservaAprovacao[];
        erroPendentes: string | null;
        erroAprovadas: string | null;
    }> = {}
) {
    const props = {
        role: "WEG",
        pendentes: [pendenteSala, pendenteNotebook],
        aprovadas: [aprovadaTablet],
        erroPendentes: null,
        erroAprovadas: null,
        ...over,
    };
    return render(<AprovacaoReservas {...props} />);
}

function cartaoDe(recurso: string) {
    return screen.getByText(recurso).closest("li") as HTMLElement;
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. VISÃO DA WEG (DUAS COLUNAS)
// ===========================================================================
describe("AprovacaoReservas — Visão da WEG", () => {
    it("mostra as duas colunas com os respectivos contadores", () => {
        renderizar();

        expect(
            screen.getByRole("heading", { name: /Aguardando aprovação da WEG/ })
        ).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /^Aprovadas/ })).toBeInTheDocument();
        expect(screen.getByLabelText("2 reservas")).toBeInTheDocument();
        expect(screen.getByLabelText("1 reservas")).toBeInTheDocument();
    });

    it("exibe os dados de cada reserva no cartão", () => {
        renderizar();

        expect(screen.getByText("Sala de Reunião A")).toBeInTheDocument();
        expect(screen.getByText("Notebook Dell")).toBeInTheDocument();
        expect(screen.getByText("Tablet Galaxy")).toBeInTheDocument();
        expect(screen.getByText("15/06/2026 · 08:00 às 10:00")).toBeInTheDocument();
        expect(screen.getByText(/2 unidades/)).toBeInTheDocument();
        expect(screen.getByText(/1 unidade/)).toBeInTheDocument();
        expect(screen.getAllByText("Ana Souza · Analista · Treinamento")).toHaveLength(3);
    });

    it("marca apenas as reservas pré-aprovadas pelo SENAI", () => {
        renderizar();

        expect(screen.getAllByText("Pré-Aprovado pelo SENAI")).toHaveLength(2);
        expect(
            within(cartaoDe("Notebook Dell")).queryByText("Pré-Aprovado pelo SENAI")
        ).not.toBeInTheDocument();
    });

    it("mostra o rótulo do tipo de reserva", () => {
        renderizar();

        expect(within(cartaoDe("Sala de Reunião A")).getByText("Sala")).toBeInTheDocument();
        expect(within(cartaoDe("Notebook Dell")).getByText("Notebook")).toBeInTheDocument();
        expect(within(cartaoDe("Tablet Galaxy")).getByText("Tablet")).toBeInTheDocument();
    });

    it("oferece Recusar/Aprovar nas pendentes e Cancelar nas aprovadas", () => {
        renderizar();

        const pendente = within(cartaoDe("Sala de Reunião A"));
        expect(pendente.getByRole("button", { name: "Recusar" })).toBeInTheDocument();
        expect(pendente.getByRole("button", { name: "Aprovar" })).toBeInTheDocument();

        const aprovada = within(cartaoDe("Tablet Galaxy"));
        expect(aprovada.getByRole("button", { name: "Cancelar Reserva" })).toBeInTheDocument();
        expect(aprovada.queryByRole("button", { name: "Aprovar" })).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 2. AÇÕES
// ===========================================================================
describe("AprovacaoReservas — Ações", () => {
    it("abre a ação de recusar a partir do cartão pendente", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(cartaoDe("Sala de Reunião A")).getByRole("button", { name: "Recusar" })
        );

        expect(screen.getByRole("dialog")).toHaveTextContent("RECUSAR:sala-1");
        expect(screen.getByRole("dialog")).toHaveTextContent("STAGE:WEG");

        await user.click(screen.getByRole("button", { name: "fechar-acao" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("abre a ação de aprovar e atualiza a página ao concluir", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(cartaoDe("Sala de Reunião A")).getByRole("button", { name: "Aprovar" })
        );
        expect(screen.getByRole("dialog")).toHaveTextContent("APROVAR:sala-1");
        expect(screen.getByRole("dialog")).toHaveTextContent("STAGE:WEG");

        await user.click(screen.getByRole("button", { name: "concluir-acao" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("abre a ação de aprovar para dispositivos a partir do cartão pendente", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(cartaoDe("Notebook Dell")).getByRole("button", { name: "Aprovar" })
        );
        expect(screen.getByRole("dialog")).toHaveTextContent("APROVAR:note-1");
    });

    it("abre o cancelamento a partir do cartão aprovado", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(cartaoDe("Tablet Galaxy")).getByRole("button", { name: "Cancelar Reserva" })
        );

        expect(screen.getByRole("dialog")).toHaveTextContent("CANCELAR:tab-1");
    });
});

// ===========================================================================
// 3. ESTADOS VAZIOS E DE ERRO
// ===========================================================================
describe("AprovacaoReservas — Estados", () => {
    it("mostra as mensagens de lista vazia", () => {
        renderizar({ pendentes: [], aprovadas: [] });

        expect(
            screen.getByText("Não há reservas aguardando aprovação no momento.")
        ).toBeInTheDocument();
        expect(
            screen.getByText("Nenhuma reserva aprovada no momento.")
        ).toBeInTheDocument();
    });

    it("mostra o erro da coluna de pendentes", () => {
        renderizar({ erroPendentes: "Falha ao carregar pendentes" });

        expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar pendentes");
        expect(
            screen.queryByText("Não há reservas aguardando aprovação no momento.")
        ).not.toBeInTheDocument();
    });

    it("mostra o erro da coluna de aprovadas", () => {
        renderizar({ erroAprovadas: "Falha ao carregar aprovadas" });

        expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar aprovadas");
        expect(
            screen.queryByText("Nenhuma reserva aprovada no momento.")
        ).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 5. OUTROS PERFIS
// ===========================================================================
describe("AprovacaoReservas — Outros perfis", () => {
    it.each(["SENAI", "MANAGEMENT"])(
        "mostra só a fila de pendentes da SENAI para %s",
        (role) => {
            renderizar({ role });

            expect(
                screen.getByRole("heading", { name: /Aguardando aprovação da SENAI/ })
            ).toBeInTheDocument();
            expect(screen.queryByRole("heading", { name: /^Aprovadas/ })).not.toBeInTheDocument();
            expect(screen.queryByText("Tablet Galaxy")).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "Cancelar Reserva" })
            ).not.toBeInTheDocument();
            expect(screen.getByText("Sala de Reunião A")).toBeInTheDocument();
        }
    );

    it("mantém as ações de aprovar e recusar para os demais perfis", () => {
        renderizar({ role: "SENAI" });

        const cartao = within(cartaoDe("Sala de Reunião A"));
        expect(cartao.getByRole("button", { name: "Aprovar" })).toBeInTheDocument();
        expect(cartao.getByRole("button", { name: "Recusar" })).toBeInTheDocument();
    });
});

describe("AprovacaoReservas — Etapa SENAI antes da WEG (US-16)", () => {
    it("desabilita Aprovar para a WEG quando a sala ainda está em PENDING_SENAI", async () => {
        const user = userEvent.setup();
        renderizar({ pendentes: [reserva({ id: "sala-2", status: "PENDING_SENAI", preAprovadaSenai: false })] });

        const cartao = within(cartaoDe("Sala de Reunião A"));
        const aprovar = cartao.getByRole("button", { name: "Aprovar" });

        expect(aprovar).toBeDisabled();
        expect(cartao.getByText("Aguardando SENAI")).toBeInTheDocument();
        expect(cartao.getByRole("button", { name: "Recusar" })).toBeEnabled();

        await user.click(aprovar);
        expect(screen.queryByText("APROVAR:sala-2")).not.toBeInTheDocument();
    });

    it("libera Aprovar para a WEG quando a sala está em PENDING_WEG", async () => {
        const user = userEvent.setup();
        renderizar({ pendentes: [reserva({ id: "sala-3", status: "PENDING_WEG" })] });

        const aprovar = within(cartaoDe("Sala de Reunião A")).getByRole("button", { name: "Aprovar" });
        expect(aprovar).toBeEnabled();

        await user.click(aprovar);
        expect(screen.getByText("APROVAR:sala-3")).toBeInTheDocument();
    });

    it("não bloqueia o MANAGEMENT, que é a própria etapa SENAI", () => {
        renderizar({ role: "MANAGEMENT", pendentes: [reserva({ status: "PENDING_SENAI" })] });

        expect(
            within(cartaoDe("Sala de Reunião A")).getByRole("button", { name: "Aprovar" })
        ).toBeEnabled();
    });
});
