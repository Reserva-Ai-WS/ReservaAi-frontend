/**
 * Testes para src/components/form/ListaCodigos.tsx (substitui CodesInput e RemoveDeviceCodeInput):
 * - Rótulo, placeholder padrão/personalizado e limite de dígitos
 * - Aceita só números
 * - Adicionar pelo botão e pelo Enter; não adiciona incompleto nem repetido
 * - Lista numerada e remoção
 * - Estado desabilitado e erro
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListaCodigos } from "@/components/form/ListaCodigos";

function Controlado({ inicial = [], onMudar = () => {}, ...resto }: {
    inicial?: string[]; onMudar?: (codigos: string[]) => void;
} & Partial<Omit<React.ComponentProps<typeof ListaCodigos>, "codigos" | "onChange">>) {
    const [codigos, setCodigos] = useState<string[]>(inicial);
    return (
        <ListaCodigos
            codigos={codigos}
            onChange={(proximos) => { setCodigos(proximos); onMudar(proximos); }}
            {...resto}
        />
    );
}

describe("ListaCodigos — Entrada", () => {
    it("mostra o rótulo, o placeholder padrão e o limite de 5 dígitos", () => {
        render(<Controlado />);

        const input = screen.getByLabelText("Código");
        expect(input).toHaveAttribute("placeholder", "Digite o código (5 números)");
        expect(input).toHaveAttribute("maxLength", "5");
    });

    it("aceita id e placeholder personalizados", () => {
        render(<Controlado id="remove-device-code" placeholder="Digite o código" />);

        const input = screen.getByLabelText("Código");
        expect(input).toHaveAttribute("id", "remove-device-code");
        expect(input).toHaveAttribute("placeholder", "Digite o código");
    });

    it("aceita apenas números", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.type(screen.getByLabelText("Código"), "12ab3");

        expect(screen.getByLabelText("Código")).toHaveValue("123");
    });

    it("só habilita o '+' com o código completo", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        const adicionar = screen.getByRole("button", { name: "Adicionar código" });
        expect(adicionar).toBeDisabled();

        await user.type(screen.getByLabelText("Código"), "1234");
        expect(adicionar).toBeDisabled();

        await user.type(screen.getByLabelText("Código"), "5");
        expect(adicionar).toBeEnabled();
    });
});

describe("ListaCodigos — Adicionar e remover", () => {
    it("adiciona pelo botão e limpa o campo", async () => {
        const user = userEvent.setup();
        const onMudar = jest.fn();
        render(<Controlado onMudar={onMudar} />);

        await user.type(screen.getByLabelText("Código"), "12345");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(onMudar).toHaveBeenLastCalledWith(["12345"]);
        expect(screen.getByLabelText("Código")).toHaveValue("");
        expect(screen.getByText("12345")).toBeInTheDocument();
    });

    it("adiciona ao pressionar Enter sem enviar o formulário", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><Controlado /></form>);

        await user.type(screen.getByLabelText("Código"), "54321{Enter}");

        expect(screen.getByText("54321")).toBeInTheDocument();
        expect(screen.getByLabelText("Código")).toHaveValue("");
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("não adiciona um código repetido", async () => {
        const user = userEvent.setup();
        render(<Controlado inicial={["11111"]} />);

        await user.type(screen.getByLabelText("Código"), "11111");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(screen.getAllByText("11111")).toHaveLength(1);
    });

    it("numera os códigos na ordem em que foram adicionados", () => {
        render(<Controlado inicial={["11111", "22222"]} />);

        const itens = screen.getAllByRole("listitem");
        expect(itens[0]).toHaveTextContent("111111");
        expect(itens[1]).toHaveTextContent("222222");
    });

    it("remove o código pela lixeira", async () => {
        const user = userEvent.setup();
        render(<Controlado inicial={["11111", "22222"]} />);

        await user.click(screen.getByRole("button", { name: "Remover código 11111" }));

        expect(screen.queryByText("11111")).not.toBeInTheDocument();
        expect(screen.getByText("22222")).toBeInTheDocument();
    });

    it("não mostra a lista quando não há códigos", () => {
        render(<Controlado />);

        expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });
});

describe("ListaCodigos — Desabilitado e erro", () => {
    it("desabilita o campo, o '+' e as lixeiras", () => {
        render(<Controlado inicial={["12345"]} disabled />);

        expect(screen.getByLabelText("Código")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Adicionar código" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Remover código 12345" })).toBeDisabled();
    });

    it("mostra o erro e marca o campo como inválido", () => {
        render(<Controlado id="codigo" erro="Adicione ao menos um código." />);

        expect(screen.getByRole("alert")).toHaveTextContent("Adicione ao menos um código.");
        expect(screen.getByLabelText("Código")).toHaveAttribute("aria-invalid", "true");
    });
});
