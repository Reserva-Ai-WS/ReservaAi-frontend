"use client";
import { SCROLL } from "@/lib/scrollbar";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { cadastrarUsuario } from "./api";
import type { NovoUsuario, Role } from "./types";
import { ROLES, ROTULO_ROLE, errosDoProblema, validar, type CampoUsuario, type ErrosUsuario } from "./utils";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { CampoTexto } from "@/components/form/CampoTexto";
import { CampoSelect } from "@/components/form/CampoSelect";

const VAZIO: NovoUsuario = { name: "", registration: "", email: "", role: ""};

function Formulario({ onCancelar, onSucesso }: { onCancelar: () => void; onSucesso: () => void }) {
    const [valores, setValores] = useState<NovoUsuario>(VAZIO);
    const [erros, setErros] = useState<ErrosUsuario>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    function alterar(nome: CampoUsuario, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined }));
    }

    const props = (nome: CampoUsuario) => ({
        id: nome,
        value: valores[nome],
        disabled: enviando,
        erro: erros[nome],
    });

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const invalidos = validar(valores);
        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            await cadastrarUsuario(valores);
            toast.success("Usuário cadastrado com sucesso.");
            onSucesso();
        } catch (e) {
            if (!(e instanceof ApiError)) {
                setErroGeral(ERRO_CONEXAO);
            } else {
                const porCampo = errosDoProblema(e.problema);
                if (Object.keys(porCampo).length) setErros(porCampo);
                else setErroGeral(e.message);
            }
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
            <CampoTexto
                {...props("name")}
                rotulo="Nome completo"
                onChange={(e) => alterar("name", e.target.value)}
                placeholder="Ex.: Maria da Silva"
                autoComplete="off"
            />

            <div className="grid gap-5 sm:grid-cols-2">
                <CampoTexto
                    {...props("registration")}
                    rotulo="Número de cadastro"
                    onChange={(e) => alterar("registration", e.target.value.replace(/\D/g, "").slice(0, 5))}
                    inputMode="numeric"
                    maxLength={5}
                    pattern="\d{5}"
                    placeholder="00000"
                    autoComplete="off"
                />

                <CampoSelect
                    {...props("role")}
                    rotulo="Perfil"
                    onChange={(e) => alterar("role", e.target.value as Role)}
                    opcoes={ROLES.map((r) => ({ valor: r, rotulo: ROTULO_ROLE[r] }))}
                />
            </div>

            <CampoTexto
                {...props("email")}
                rotulo="E-mail"
                dica="Será usado para o login e para redefinição de senha"
                onChange={(e) => alterar("email", e.target.value)}
                type="email"
                placeholder="nome@weg.net"
                autoComplete="off"
            />

            <Aviso>
                O usuário terá acesso ao sistema conforme o <b>perfil</b> escolhido.<br />
                Todos os campos são obrigatórios
            </Aviso>

            {erroGeral && (
                <MensagemErro>{erroGeral}</MensagemErro>
            )}

            <div className="grid grid-cols-2 gap-4">
                <Botao variante="secundario" disabled={enviando} onClick={onCancelar}>Cancelar</Botao>
                <Botao
                    type="submit"
                    disabled={!valores.role}
                    carregando={enviando}
                    textoCarregando="Salvando..."
                >
                    Salvar alterações
                </Botao>
            </div>
        </form>
    );
}

export function ModalCadastroUsuario({ aberto, onFechar, onCadastrado }: {
    aberto: boolean; onFechar: () => void; onCadastrado: () => void;
}) {
    return (
        <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
            <DialogContent
                showCloseButton={false}
                className={`max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10 ${SCROLL}`}
            >
                <BotaoFechar onClick={onFechar} />

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Cadastrar usuário</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Administrador - Usuários</DialogDescription>

                <Formulario onCancelar={onFechar} onSucesso={onCadastrado} />
            </DialogContent>
        </Dialog>
    );
}
