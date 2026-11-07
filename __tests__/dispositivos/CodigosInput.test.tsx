/**
 * Testes para os inputs de código de dispositivo:
 * - src/features/dispositivos/CadastroCodigoInput.tsx (CodesInput)
 * - src/features/dispositivos/RemoverCodigoInput.tsx (RemoveDeviceCodeInput)
 *
 * Cobrem: entrada apenas numérica com 5 dígitos, botão de adicionar
 * desabilitado até completar, adição por clique e por Enter, bloqueio de
 * duplicados, remoção da lista, numeração e estado desabilitado.
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CodesInput } from "@/features/dispositivos/CadastroCodigoInput";
import { RemoveDeviceCodeInput } from "@/features/dispositivos/RemoverCodigoInput";

function Harness({
    inicial = [],
    disabled = false,
    onChange,
}: {
    inicial?: string[];
    disabled?: boolean;
    onChange: (codes: string[]) => void;
}) {
    const [codes, setCodes] = useState(inicial);
    return (
        <CodesInput
            codes={codes}
            onChange={(next) => {
                setCodes(next);
                onChange(next);
            }}
            disabled={disabled}
        />
    );
}

function HarnessRemover({
    inicial = [],
    disabled = false,
    onChange,
}: {
    inicial?: string[];
    disabled?: boolean;
    onChange: (codes: string[]) => void;
}) {
    const [codes, setCodes] = useState(inicial);
    return (
        <RemoveDeviceCodeInput
            codes={codes}
            onChange={(next) => {
                setCodes(next);
                onChange(next);
            }}
            disabled={disabled}
        />
    );
}

// ===========================================================================
// 1. CODES INPUT (cadastro)
// ===========================================================================
describe("CodesInput — Entrada", () => {
    it("mostra o rótulo, o placeholder e o limite de 5 dígitos", () => {
        render(<Harness onChange={jest.fn()} />);

        const input = screen.getByLabelText("Código");
        expect(input).toHaveAttribute("placeholder", "Digite o código (5 números)");
        expect(input).toHaveAttribute("maxLength", "5");
        expect(input).toHaveAttribute("inputMode", "numeric");
    });

    it("descarta caracteres que não são números", async () => {
        const user = userEvent.setup();
        render(<Harness onChange={jest.fn()} />);

        await user.type(screen.getByLabelText("Código"), "12ab3");

        expect(screen.getByLabelText("Código")).toHaveValue("123");
    });

    it("habilita o botão apenas quando o código tem 5 dígitos", async () => {
        const user = userEvent.setup();
        render(<Harness onChange={jest.fn()} />);

        const input = screen.getByLabelText("Código");
        const adicionar = screen.getByRole("button", { name: "Adicionar código" });

        expect(adicionar).toBeDisabled();

        await user.type(input, "1234");
        expect(adicionar).toBeDisabled();

        await user.type(input, "5");
        expect(adicionar).toBeEnabled();
    });
});

describe("CodesInput — Adicionar e remover", () => {
    it("adiciona o código pelo botão e limpa o campo", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Harness onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "12345");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(onChange).toHaveBeenCalledWith(["12345"]);
        expect(screen.getByLabelText("Código")).toHaveValue("");
        expect(screen.getByText("12345")).toBeInTheDocument();
    });

    it("adiciona o código ao pressionar Enter", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Harness onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "54321{Enter}");

        expect(onChange).toHaveBeenCalledWith(["54321"]);
        expect(screen.getByLabelText("Código")).toHaveValue("");
    });

    it("não adiciona códigos duplicados", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Harness inicial={["11111"]} onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "11111");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getAllByText("11111")).toHaveLength(1);
    });

    it("numera os códigos na lista", () => {
        render(<Harness inicial={["11111", "22222"]} onChange={jest.fn()} />);

        expect(screen.getByText("11111")).toBeInTheDocument();
        expect(screen.getByText("22222")).toBeInTheDocument();
        expect(screen.getByText("1")).toBeInTheDocument();
        expect(screen.getByText("2")).toBeInTheDocument();
    });

    it("remove o código clicado", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Harness inicial={["11111", "22222"]} onChange={onChange} />);

        await user.click(
            screen.getByRole("button", { name: "Remover código 11111 da lista" })
        );

        expect(onChange).toHaveBeenCalledWith(["22222"]);
        expect(screen.queryByText("11111")).not.toBeInTheDocument();
        expect(screen.getByText("22222")).toBeInTheDocument();
    });
});

describe("CodesInput — Desabilitado", () => {
    it("desabilita campo, botão de adicionar e remoção", () => {
        render(<Harness inicial={["12345"]} disabled onChange={jest.fn()} />);

        expect(screen.getByLabelText("Código")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Adicionar código" })).toBeDisabled();
        expect(
            screen.getByRole("button", { name: "Remover código 12345 da lista" })
        ).toBeDisabled();
    });

    it("não altera a lista quando desabilitado", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Harness inicial={["12345"]} disabled onChange={onChange} />);

        await user.click(
            screen.getByRole("button", { name: "Remover código 12345 da lista" })
        );

        expect(onChange).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 2. REMOVE DEVICE CODE INPUT (edição)
// ===========================================================================
describe("RemoveDeviceCodeInput — Entrada", () => {
    it("mostra o rótulo, o placeholder e o limite de 5 dígitos", () => {
        render(<HarnessRemover onChange={jest.fn()} />);

        const input = screen.getByLabelText("Código");
        expect(input).toHaveAttribute("placeholder", "Digite o código");
        expect(input).toHaveAttribute("maxLength", "5");
    });

    it("descarta caracteres que não são números", async () => {
        const user = userEvent.setup();
        render(<HarnessRemover onChange={jest.fn()} />);

        await user.type(screen.getByLabelText("Código"), "98xy7");

        expect(screen.getByLabelText("Código")).toHaveValue("987");
    });

    it("habilita o botão apenas quando o código tem 5 dígitos", async () => {
        const user = userEvent.setup();
        render(<HarnessRemover onChange={jest.fn()} />);

        const adicionar = screen.getByRole("button", { name: "Adicionar código" });
        expect(adicionar).toBeDisabled();

        await user.type(screen.getByLabelText("Código"), "12345");
        expect(adicionar).toBeEnabled();
    });
});

describe("RemoveDeviceCodeInput — Adicionar e remover", () => {
    it("adiciona o código pelo botão e limpa o campo", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<HarnessRemover onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "12345");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(onChange).toHaveBeenCalledWith(["12345"]);
        expect(screen.getByLabelText("Código")).toHaveValue("");
        expect(screen.getByText("12345")).toBeInTheDocument();
    });

    it("adiciona o código ao pressionar Enter", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<HarnessRemover onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "54321{Enter}");

        expect(onChange).toHaveBeenCalledWith(["54321"]);
        expect(screen.getByLabelText("Código")).toHaveValue("");
    });

    it("não adiciona códigos duplicados", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<HarnessRemover inicial={["11111"]} onChange={onChange} />);

        await user.type(screen.getByLabelText("Código"), "11111");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getAllByText("11111")).toHaveLength(1);
    });

    it("numera os códigos na lista", () => {
        render(<HarnessRemover inicial={["11111", "22222"]} onChange={jest.fn()} />);

        expect(screen.getByText("1")).toBeInTheDocument();
        expect(screen.getByText("2")).toBeInTheDocument();
    });

    it("remove o código clicado", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<HarnessRemover inicial={["11111", "22222"]} onChange={onChange} />);

        await user.click(screen.getByRole("button", { name: "Remover código 11111" }));

        expect(onChange).toHaveBeenCalledWith(["22222"]);
        expect(screen.queryByText("11111")).not.toBeInTheDocument();
        expect(screen.getByText("22222")).toBeInTheDocument();
    });
});

describe("RemoveDeviceCodeInput — Desabilitado", () => {
    it("desabilita campo, botão de adicionar e remoção", () => {
        render(<HarnessRemover inicial={["12345"]} disabled onChange={jest.fn()} />);

        expect(screen.getByLabelText("Código")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Adicionar código" })).toBeDisabled();
        expect(
            screen.getByRole("button", { name: "Remover código 12345" })
        ).toBeDisabled();
    });

    it("não altera a lista quando desabilitado", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<HarnessRemover inicial={["12345"]} disabled onChange={onChange} />);

        await user.click(screen.getByRole("button", { name: "Remover código 12345" }));

        expect(onChange).not.toHaveBeenCalled();
    });
});
