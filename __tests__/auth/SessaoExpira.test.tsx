/**
 * Testes para src/features/auth/SessaoExpira.tsx:
 * - Ao chegar o instante de expiração chama logout() e envia para /login
 * - Não faz nada antes de expirar nem quando expiraEm é null
 * - Ao voltar para a aba depois de expirar encerra a sessão
 * - Cancela o agendamento ao desmontar
 */
import { act, render } from "@testing-library/react";
import { SessaoExpira } from "@/features/auth/SessaoExpira";
import { logout } from "@/features/auth/api";

const mockReplace = jest.fn();
const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
}));

jest.mock("@/features/auth/api", () => ({
    logout: jest.fn(),
}));

const mockLogout = logout as jest.Mock;
const AGORA = new Date("2026-11-13T12:00:00Z").getTime();

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(AGORA);
    mockLogout.mockResolvedValue(true);
});

afterEach(() => {
    jest.useRealTimers();
});

describe("SessaoExpira", () => {
    it("encerra a sessão e vai para /login quando o token expira", async () => {
        render(<SessaoExpira expiraEm={AGORA + 60_000} />);

        await act(async () => {
            jest.advanceTimersByTime(60_000);
        });

        expect(mockLogout).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith("/login");
        expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it("não encerra antes do instante de expiração", async () => {
        render(<SessaoExpira expiraEm={AGORA + 60_000} />);

        await act(async () => {
            jest.advanceTimersByTime(59_999);
        });

        expect(mockLogout).not.toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
    });

    it("não agenda nada quando a expiração é desconhecida", async () => {
        render(<SessaoExpira expiraEm={null} />);

        await act(async () => {
            jest.advanceTimersByTime(24 * 60 * 60 * 1000);
        });

        expect(mockLogout).not.toHaveBeenCalled();
    });

    it("vai para /login mesmo quando o logout falha", async () => {
        mockLogout.mockRejectedValue(new Error("rede"));
        render(<SessaoExpira expiraEm={AGORA + 1_000} />);

        await act(async () => {
            jest.advanceTimersByTime(1_000);
        });

        expect(mockReplace).toHaveBeenCalledWith("/login");
    });

    it("encerra ao voltar para a aba depois de expirar", async () => {
        render(<SessaoExpira expiraEm={AGORA + 60_000} />);

        jest.setSystemTime(AGORA + 120_000);
        await act(async () => {
            document.dispatchEvent(new Event("visibilitychange"));
        });

        expect(mockLogout).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith("/login");
    });

    it("cancela o agendamento ao desmontar", async () => {
        const { unmount } = render(<SessaoExpira expiraEm={AGORA + 60_000} />);

        unmount();
        await act(async () => {
            jest.advanceTimersByTime(60_000);
        });

        expect(mockLogout).not.toHaveBeenCalled();
    });
});
