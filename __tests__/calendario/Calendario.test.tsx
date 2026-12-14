/**
 * Testes para src/features/calendario/Calendario.tsx:
 * - Cabeçalho, texto de apoio e dias da semana
 * - Grade do mês atual, com o nome do mês só no seletor de mês (sem repetir na grade)
 * - Dias com reserva viram botão com a quantidade (não há mais o botão "Ver Reservas")
 * - Navegação para o mês anterior e o próximo
 */
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Calendario } from "@/features/calendario/Calendario";
import { nomeDoMes } from "@/lib/calendario";

const JUNHO = new Date(2026, 5, 1);
const JULHO = new Date(2026, 6, 1);
const MAIO = new Date(2026, 4, 1);

function reservaEm(inicio: string) {
    return { id: inicio, tipo: "SALA" as const, nome: "Sala de Reunião A", inicio, fim: inicio };
}

function botoesDoMes(rotulo: string) {
    const pill = screen.getAllByText(rotulo)[0].closest("div") as HTMLElement;
    return within(pill).getAllByRole("button");
}

beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 15, 12));
});

afterEach(() => {
    jest.useRealTimers();
});

describe("Calendario — Estrutura", () => {
    it("mostra o título e o texto de apoio", () => {
        render(<Calendario />);

        expect(
            screen.getByRole("heading", { name: "Calendário de Reservas" })
        ).toBeInTheDocument();
        expect(
            screen.getByText(/Veja as datas disponíveis para reserva de sala e dispositivos\./)
        ).toBeInTheDocument();
    });

    it("mostra os dias da semana de domingo a sábado", () => {
        render(<Calendario />);

        ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"].forEach(
            (dia) => {
                expect(screen.getByText(dia)).toBeInTheDocument();
            }
        );
    });

    it("mostra o mês atual uma única vez, no seletor de mês", () => {
        render(<Calendario />);

        expect(screen.getAllByText(nomeDoMes(JUNHO))).toHaveLength(1);
    });

    it("mostra os dias do mês atual na grade", () => {
        render(<Calendario />);

        // A grade de junho/2026 vai de 31/05 a 04/07, então os dias 1..30 aparecem.
        for (let dia = 1; dia <= 30; dia++) {
            expect(screen.getAllByText(String(dia)).length).toBeGreaterThan(0);
        }
    });
});

describe("Calendario — Reservas", () => {
    it("deixa clicáveis apenas os dias do mês com reserva", () => {
        render(<Calendario reservas={[reservaEm("2026-06-15T15:00:00Z")]} />);

        expect(screen.getAllByRole("button", { name: /^Ver reservas de/ })).toHaveLength(1);
    });

    it("ignora reservas de dias vizinhos que aparecem na grade", () => {
        render(<Calendario reservas={[reservaEm("2026-05-31T15:00:00Z"), reservaEm("2026-07-01T15:00:00Z")]} />);

        expect(screen.queryByRole("button", { name: /^Ver reservas de/ })).not.toBeInTheDocument();
    });

    it("mostra vários dias com reserva", () => {
        render(
            <Calendario
                reservas={[
                    reservaEm("2026-06-15T15:00:00Z"),
                    reservaEm("2026-06-22T15:00:00Z"),
                    reservaEm("2026-06-30T15:00:00Z"),
                ]}
            />
        );

        expect(screen.getAllByRole("button", { name: /^Ver reservas de/ })).toHaveLength(3);
    });

    it("informa a quantidade de reservas do dia", () => {
        render(
            <Calendario
                reservas={[reservaEm("2026-06-15T15:00:00Z"), reservaEm("2026-06-15T18:00:00Z"), reservaEm("2026-06-22T15:00:00Z")]}
            />
        );

        expect(screen.getByRole("button", { name: "Ver reservas de 15 de junho: 2 reservas" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ver reservas de 22 de junho: 1 reserva" })).toBeInTheDocument();
    });

    it("abre o pop-up do dia ao clicar no dia", () => {
        render(<Calendario reservas={[reservaEm("2026-06-15T15:00:00Z")]} />);

        fireEvent.click(screen.getByRole("button", { name: /^Ver reservas de 15 de junho/ }));

        expect(screen.getByText("Reservas do Dia")).toBeInTheDocument();
    });

    it("lista os dias com reserva do mês abaixo do calendário (celular)", () => {
        render(<Calendario reservas={[reservaEm("2026-06-15T15:00:00Z"), reservaEm("2026-06-22T15:00:00Z")]} />);

        const lista = screen.getByRole("heading", { name: "Reservas do mês" }).nextElementSibling as HTMLElement;
        expect(within(lista).getAllByRole("button")).toHaveLength(2);
    });

    it("destaca o dia de hoje", () => {
        const { container } = render(<Calendario />);

        const hoje = container.querySelectorAll('[aria-current="date"]');
        expect(hoje).toHaveLength(1);
        expect(hoje[0]).toHaveTextContent(/^15/);
    });

    it("ignora datas em formato não ISO", () => {
        render(<Calendario reservas={[reservaEm("15/06/2026")]} />);

        expect(screen.queryByRole("button", { name: /^Ver reservas de/ })).not.toBeInTheDocument();
    });
});

describe("Calendario — Navegação", () => {
    it("avança para o próximo mês", () => {
        render(<Calendario />);

        fireEvent.click(botoesDoMes(nomeDoMes(JUNHO))[1]);

        expect(screen.getAllByText(nomeDoMes(JULHO))).toHaveLength(1);
        expect(screen.queryByText(nomeDoMes(JUNHO))).not.toBeInTheDocument();
    });

    it("volta para o mês anterior", () => {
        render(<Calendario />);

        fireEvent.click(botoesDoMes(nomeDoMes(JUNHO))[0]);

        expect(screen.getAllByText(nomeDoMes(MAIO))).toHaveLength(1);
    });

    it("o botão Hoje volta ao mês atual e fica desativado nele", () => {
        render(<Calendario />);

        const botaoHoje = screen.getByRole("button", { name: "Hoje" });
        expect(botaoHoje).toBeDisabled();

        fireEvent.click(botoesDoMes(nomeDoMes(JUNHO))[1]);
        fireEvent.click(botoesDoMes(nomeDoMes(JULHO))[1]);
        expect(botaoHoje).toBeEnabled();

        fireEvent.click(botaoHoje);

        expect(screen.getAllByText(nomeDoMes(JUNHO))).toHaveLength(1);
        expect(botaoHoje).toBeDisabled();
    });

    it("volta ao mês atual depois de avançar", () => {
        render(<Calendario />);

        fireEvent.click(botoesDoMes(nomeDoMes(JUNHO))[1]);
        fireEvent.click(botoesDoMes(nomeDoMes(JULHO))[0]);

        expect(screen.getAllByText(nomeDoMes(JUNHO))).toHaveLength(1);
    });
});
