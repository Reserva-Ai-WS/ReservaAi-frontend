import { BotaoLink } from "@/components/base/BotaoLink";
import { CaixaStatus } from "@/components/base/CaixaStatus";
import { Selo } from "@/components/base/Selo";
import { cn } from "@/lib/utils";
import type { Device } from "./types";

type ListaSelecaoDispositivosProps = {
    dispositivos: Device[];
    selecionados: string[];
    onAlternar: (codigo: string) => void;
    onAlternarTodos: () => void;
    rotuloTipo: string;
    carregando: boolean;
    erroCarregamento: string | null;
    onTentarNovamente: () => void;
    mensagemVazia: string;
    rotulo?: string;
    disabled?: boolean;
    erro?: string;
};

export function ListaSelecaoDispositivos({
    dispositivos,
    selecionados,
    onAlternar,
    onAlternarTodos,
    rotuloTipo,
    carregando,
    erroCarregamento,
    onTentarNovamente,
    mensagemVazia,
    rotulo = "Códigos dos dispositivos",
    disabled = false,
    erro,
}: ListaSelecaoDispositivosProps) {
    const prontos = !carregando && !erroCarregamento;
    const todosSelecionados =
        dispositivos.length > 0 && dispositivos.every((d) => selecionados.includes(d.serialNumber));

    return (
        <fieldset className="space-y-2" disabled={disabled || carregando}>
            <div className="flex min-h-[24px] items-center justify-between gap-3">
                <legend className="text-base font-semibold text-[#151520]">{rotulo}</legend>

                {prontos && dispositivos.length > 0 && (
                    <BotaoLink onClick={onAlternarTodos} disabled={disabled}>
                        {todosSelecionados ? "Limpar seleção" : "Selecionar todos"}
                    </BotaoLink>
                )}
            </div>

            {carregando && <CaixaStatus variante="carregando">Carregando dispositivos...</CaixaStatus>}

            {!carregando && erroCarregamento && (
                <CaixaStatus
                    variante="erro"
                    acao={<BotaoLink onClick={onTentarNovamente} disabled={disabled}>Tentar novamente</BotaoLink>}
                >
                    {erroCarregamento}
                </CaixaStatus>
            )}

            {prontos && dispositivos.length === 0 && <CaixaStatus>{mensagemVazia}</CaixaStatus>}

            {prontos && dispositivos.length > 0 && (
                <div className="overflow-hidden rounded-[13px] border border-[#272477] bg-[#f7f7fb]">
                    {dispositivos.map((dispositivo, indice) => (
                        <label
                            key={dispositivo.id}
                            className={cn(
                                "flex min-h-[54px] cursor-pointer items-center gap-3 px-[18px] transition hover:bg-[#eef1f8]",
                                indice > 0 && "border-t border-[#7775a8]",
                                disabled && "cursor-not-allowed opacity-60"
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={selecionados.includes(dispositivo.serialNumber)}
                                disabled={disabled}
                                onChange={() => onAlternar(dispositivo.serialNumber)}
                                aria-label={`${dispositivo.serialNumber} - ${rotuloTipo}`}
                                className="size-5 shrink-0 cursor-pointer accent-[#003078] disabled:cursor-not-allowed"
                            />

                            <span className="min-w-0 flex-1 break-all text-[16px] font-semibold text-[#151520]">
                                {dispositivo.serialNumber}
                            </span>

                            <Selo
                                formato="pilula"
                                cor={dispositivo.available ? "verde" : "vermelho"}
                                data-testid={`status-${dispositivo.serialNumber}`}
                            >
                                {dispositivo.available ? "Disponível" : "Indisponível"}
                            </Selo>
                        </label>
                    ))}
                </div>
            )}

            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
        </fieldset>
    );
}
