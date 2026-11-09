/**
 * Testes para a página inicial (src/app/(app)/page.tsx), que carrega as salas
 * do backend e as entrega ao PainelReserva:
 * - Mapeamento de { id, location } para SalaOpcao { id, nome }
 * - Permissão de catálogo (somente WEG)
 * - Lista vazia quando o backend responde erro ou a chamada falha
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockPainel = jest.fn();

jest.mock("next/headers", () => ({
    cookies: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
    apiFetch: jest.fn(),
}));

jest.mock("@/features/calendario/Calendario", () => ({
    Calendario: () => <div data-testid="calendario" />,
}));

jest.mock("@/features/calendario/AtualizarPeriodicamente", () => ({
    AtualizarPeriodicamente: () => null,
}));

jest.mock("@/features/calendario/PainelReserva", () => ({
    PainelReserva: (props: Record<string, unknown>) => {
        mockPainel(props);
        return <div data-testid={`painel-${props.tipo as string}`} />;
    },
}));

import CalendarioPage from "@/app/(app)/page";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

// jsdom não possui Response: usamos um dublê mínimo consumido pela página
function fakeResponse(body: unknown, init?: { ok?: boolean; status?: number }) {
    const ok = init?.ok ?? true;
    return {
        ok,
        status: init?.status ?? (ok ? 200 : 500),
        json: async () => body,
        text: async () => JSON.stringify(body),
    };
}

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

function cookieStore(role?: string) {
    return {
        get: (name: string) =>
            name === "role" && role !== undefined ? { value: role } : undefined,
    };
}

function propsDoPainel(tipo: "sala" | "dispositivo") {
    const chamada = mockPainel.mock.calls.find(([props]) => props.tipo === tipo);
    return chamada?.[0] as Record<string, unknown> | undefined;
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("Página inicial — carregamento de salas", () => {
    it("mapeia location para nome e entrega as salas ao PainelReserva", async () => {
        mockCookies.mockResolvedValue(cookieStore("WEG"));
        mockApiFetch.mockResolvedValue(
            fakeResponse([
                { id: "101", location: "Sala de Reunião A", capacity: 10 },
                { id: "202", location: "Auditório", capacity: 50 },
            ])
        );

        render(await CalendarioPage());

        expect(mockApiFetch).toHaveBeenCalledWith("/rooms");
        expect(propsDoPainel("sala")).toMatchObject({
            itens: [
                { id: "101", nome: "Sala de Reunião A" },
                { id: "202", nome: "Auditório" },
            ],
            gerenciarCatalogo: true,
            role: "WEG",
        });
        expect(screen.getByTestId("painel-sala")).toBeInTheDocument();
    });

    it("não libera o gerenciamento do catálogo para perfis diferentes de WEG", async () => {
        mockCookies.mockResolvedValue(cookieStore("SENAI"));
        mockApiFetch.mockResolvedValue(fakeResponse([]));

        render(await CalendarioPage());

        expect(propsDoPainel("sala")).toMatchObject({
            itens: [],
            gerenciarCatalogo: false,
            role: "SENAI",
        });
    });

    it("entrega lista vazia quando o backend responde erro", async () => {
        mockCookies.mockResolvedValue(cookieStore("WEG"));
        mockApiFetch.mockResolvedValue(fakeResponse({}, { ok: false, status: 500 }));

        render(await CalendarioPage());

        expect(propsDoPainel("sala")).toMatchObject({ itens: [] });
    });

    it("entrega lista vazia quando a chamada ao backend falha", async () => {
        mockCookies.mockResolvedValue(cookieStore("WEG"));
        mockApiFetch.mockRejectedValue(new Error("network down"));

        render(await CalendarioPage());

        expect(propsDoPainel("sala")).toMatchObject({ itens: [] });
    });
});
