/**
 * Testes para src/features/auth/SessaoExpira.tsx:
 * - Ao chegar o instante de expiração chama logout() e envia para /login
 * - Não faz nada antes de expirar nem quando expiraEm é null
 * - Ao voltar para a aba depois de expirar encerra a sessão
 * - Cancela o agendamento ao desmontar
 * - Mostra um toast de aviso 2 minutos antes de expirar
 */
import { act, render } from "@testing-library/react";
import { toast } from "sonner";
import { AVISO_ANTES_DE_EXPIRAR_MS, MENSAGEM_AVISO_EXPIRACAO, SessaoExpira } from "@/features/auth/SessaoExpira";
import { logout } from "@/features/auth/api";

const mockReplace = jest.fn();
const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
}));

jest.mock("@/features/auth/api", () => ({
    logout: jest.fn(),
}));

jest.mock("sonner", () => ({
    toast: { warning: jest.fn() },
}));

const mockWarning = toast.warning as jest.Mock;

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

    it("avisa 2 minutos antes de a sessão expirar", async () => {
        const expiraEm = AGORA + 5 * 60_000;
        render(<SessaoExpira expiraEm={expiraEm} />);

        await act(async () => {
            jest.advanceTimersByTime(5 * 60_000 - AVISO_ANTES_DE_EXPIRAR_MS - 1);
        });
        expect(mockWarning).not.toHaveBeenCalled();

        await act(async () => {
            jest.advanceTimersByTime(1);
        });
        expect(mockWarning).toHaveBeenCalledTimes(1);
        expect(mockWarning).toHaveBeenCalledWith(MENSAGEM_AVISO_EXPIRACAO, expect.objectContaining({ id: "aviso-expiracao" }));
        expect(mockLogout).not.toHaveBeenCalled();
    });

    it("não avisa quando faltam menos de 2 minutos ao abrir a página", async () => {
        render(<SessaoExpira expiraEm={AGORA + 60_000} />);

        await act(async () => {
            jest.advanceTimersByTime(60_000);
        });

        expect(mockWarning).not.toHaveBeenCalled();
    });

    it("cancela o aviso ao desmontar", async () => {
        const { unmount } = render(<SessaoExpira expiraEm={AGORA + 5 * 60_000} />);

        unmount();
        await act(async () => {
            jest.advanceTimersByTime(5 * 60_000);
        });

        expect(mockWarning).not.toHaveBeenCalled();
    });
});
