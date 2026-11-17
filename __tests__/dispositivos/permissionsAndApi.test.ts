/**
 * Testes unitários para:
 * - src/lib/auth/device.permission.ts (Controle de permissões por perfil)
 * - src/features/dispositivos/api.ts (Funções cliente HTTP createDevices, updateDevicesAvailability, removeDevices)
 */
import { getAllowedDeviceTypes } from "@/lib/auth/device.permission";
import {
    createDevices,
    listDevices,
    updateDevicesAvailability,
    removeDevices,
} from "@/features/dispositivos/api";

// Polyfill Response para jsdom
function fakeResponse(body: string, init?: { status?: number; ok?: boolean }) {
    const status = init?.status ?? 200;
    const ok = init?.ok ?? (status >= 200 && status < 300);
    return {
        ok,
        status,
        headers: { get: () => "application/json" },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. TESTES DE PERMISSÕES (device.permission.ts)
// ===========================================================================
describe("device.permission.ts — getAllowedDeviceTypes", () => {
    it("MANAGEMENT só possui permissão para gerenciar TABLET", () => {
        const permitidos = getAllowedDeviceTypes("MANAGEMENT");
        expect(permitidos).toEqual(["TABLET"]);
        expect(permitidos).not.toContain("NOTEBOOK");
        expect(permitidos).not.toContain("HEADPHONE");
    });

    it("WEG possui permissão para gerenciar NOTEBOOK e HEADPHONE", () => {
        const permitidos = getAllowedDeviceTypes("WEG");
        expect(permitidos).toEqual(["NOTEBOOK", "HEADPHONE"]);
        expect(permitidos).not.toContain("TABLET");
    });
});

// ===========================================================================
// 2. TESTES DAS FUNÇÕES CLIENTE HTTP (features/dispositivos/api.ts)
// ===========================================================================
describe("features/dispositivos/api.ts — Funções de API de Dispositivos", () => {
    describe("listDevices()", () => {
        it("faz GET para /api/dispositivos e devolve os dispositivos normalizados", async () => {
            mockFetch.mockResolvedValue(
                fakeResponse(
                    JSON.stringify([
                        { id: "1", deviceCategory: "TABLET", serialNumber: "TB-01", available: true },
                        { id: "2", deviceCategory: "notebook", serialNumber: "NB-02", available: false },
                        { id: "3", deviceCategory: "NOTEBOOK", serialNumber: "NB-03" },
                    ])
                )
            );

            await expect(listDevices()).resolves.toEqual([
                { id: "1", deviceCategory: "TABLET", serialNumber: "TB-01", available: true },
                { id: "2", deviceCategory: "NOTEBOOK", serialNumber: "NB-02", available: false },
                { id: "3", deviceCategory: "NOTEBOOK", serialNumber: "NB-03", available: true },
            ]);

            expect(mockFetch).toHaveBeenCalledWith(
                "/api/dispositivos",
                expect.objectContaining({ cache: "no-store" })
            );
        });

        it("aceita listas paginadas e descarta itens inválidos", async () => {
            mockFetch.mockResolvedValue(
                fakeResponse(
                    JSON.stringify({
                        content: [
                            { id: "1", deviceCategory: "HEADPHONE", serialNumber: "HP-01" },
                            { id: "2", deviceCategory: "PROJETOR", serialNumber: "PR-01" },
                            { deviceCategory: "TABLET" },
                        ],
                    })
                )
            );

            await expect(listDevices()).resolves.toEqual([
                { id: "1", deviceCategory: "HEADPHONE", serialNumber: "HP-01", available: true },
            ]);
        });

        it("lança a mensagem do backend quando a listagem falha", async () => {
            mockFetch.mockResolvedValue(
                fakeResponse(JSON.stringify({ detail: "Catálogo indisponível." }), {
                    status: 500,
                    ok: false,
                })
            );

            await expect(listDevices()).rejects.toThrow("Catálogo indisponível.");
        });
    });

    describe("createDevices()", () => {
        it("faz POST para /api/dispositivos com payload correto", async () => {
            mockFetch.mockResolvedValue(fakeResponse("", { status: 201 }));

            await expect(
                createDevices({
                    deviceCategory: "NOTEBOOK",
                    serialNumbers: ["NB-001", "NB-002"],
                })
            ).resolves.toBeUndefined();

            expect(mockFetch).toHaveBeenCalledWith(
                "/api/dispositivos",
                expect.objectContaining({
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        deviceCategory: "NOTEBOOK",
                        serialNumbers: ["NB-001", "NB-002"],
                    }),
                })
            );
        });

        it("lança erro com mensagem do backend quando a criação falha", async () => {
            mockFetch.mockResolvedValue(
                fakeResponse(
                    JSON.stringify({ detail: "Número de série NB-001 já cadastrado." }),
                    { status: 409, ok: false }
                )
            );

            await expect(
                createDevices({
                    deviceCategory: "NOTEBOOK",
                    serialNumbers: ["NB-001"],
                })
            ).rejects.toThrow("Número de série NB-001 já cadastrado.");
        });
    });

    describe("updateDevicesAvailability()", () => {
        it("faz chamada para alterar status de disponibilidade", async () => {
            mockFetch.mockResolvedValue(fakeResponse("", { status: 200 }));

            await updateDevicesAvailability("TABLET", ["TAB-100"], false);

            expect(mockFetch).toHaveBeenCalledWith(
                "/api/dispositivos",
                expect.objectContaining({
                    method: "PATCH",
                    body: JSON.stringify({
                        deviceCategory: "TABLET",
                        serialNumbers: ["TAB-100"],
                        available: false,
                    }),
                })
            );
        });

        it("lança erro amigável quando status é 404 (códigos não encontrados)", async () => {
            mockFetch.mockResolvedValue(fakeResponse("", { status: 404, ok: false }));

            await expect(
                updateDevicesAvailability("TABLET", ["INEXISTENTE"], true)
            ).rejects.toThrow("Um ou mais códigos não foram encontrados nessa categoria");
        });
    });

    describe("removeDevices()", () => {
        it("faz DELETE para /api/dispositivos com categoria e números de série", async () => {
            mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

            await expect(
                removeDevices("HEADPHONE", ["HP-01", "HP-02"])
            ).resolves.toBeUndefined();

            expect(mockFetch).toHaveBeenCalledWith(
                "/api/dispositivos",
                expect.objectContaining({
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        deviceCategory: "HEADPHONE",
                        serialNumbers: ["HP-01", "HP-02"],
                    }),
                })
            );
        });

        it("lança erro amigável quando status é 404", async () => {
            mockFetch.mockResolvedValue(fakeResponse("", { status: 404, ok: false }));

            await expect(
                removeDevices("HEADPHONE", ["HP-999"])
            ).rejects.toThrow("Um ou mais códigos não foram encontrados nessa categoria.");
        });

        it("lança erro com detalhe do backend caso status seja 400 ou 409", async () => {
            mockFetch.mockResolvedValue(
                fakeResponse(
                    JSON.stringify({ detail: "Dispositivo atualmente em uso por reserva ativa." }),
                    { status: 409, ok: false }
                )
            );

            await expect(
                removeDevices("HEADPHONE", ["HP-01"])
            ).rejects.toThrow("Dispositivo atualmente em uso por reserva ativa.");
        });
    });
});
