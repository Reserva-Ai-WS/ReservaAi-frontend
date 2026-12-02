import { render } from "@testing-library/react";
import { AtualizarPeriodicamente } from "@/features/calendario/AtualizarPeriodicamente";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh }),
}));

function definirVisibilidade(estado: DocumentVisibilityState) {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => estado });
}

describe("AtualizarPeriodicamente", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        refresh.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("atualiza a página a cada 5 minutos por padrão", () => {
        render(<AtualizarPeriodicamente />);

        jest.advanceTimersByTime(5 * 60 * 1000 - 1);
        expect(refresh).not.toHaveBeenCalled();

        jest.advanceTimersByTime(1);
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("atualiza quando o usuário volta para a aba", () => {
        render(<AtualizarPeriodicamente />);

        definirVisibilidade("visible");
        document.dispatchEvent(new Event("visibilitychange"));

        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("não atualiza quando a aba fica oculta", () => {
        render(<AtualizarPeriodicamente />);

        definirVisibilidade("hidden");
        document.dispatchEvent(new Event("visibilitychange"));

        expect(refresh).not.toHaveBeenCalled();
    });

    it("para de atualizar depois de desmontado", () => {
        const { unmount } = render(<AtualizarPeriodicamente intervaloMs={1000} />);
        unmount();

        jest.advanceTimersByTime(5000);
        definirVisibilidade("visible");
        document.dispatchEvent(new Event("visibilitychange"));

        expect(refresh).not.toHaveBeenCalled();
    });
});
