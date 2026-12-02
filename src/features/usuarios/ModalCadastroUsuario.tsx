"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { cadastrarUsuario } from "./api";
import type { NovoUsuario, Role, Usuario } from "./types";
import {
    ROLES,
    ROTULO_ROLE,
    errosDoConflito,
    errosDoProblema,
    validar,
    validarUnicidade,
    type CampoUsuario,
    type ErrosUsuario,
} from "./utils";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { CampoTexto } from "@/components/form/CampoTexto";
import { CampoSelect } from "@/components/form/CampoSelect";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

const VAZIO: NovoUsuario = { name: "", registration: "", email: "", role: ""};

function Formulario({ usuarios, onCancelar, onSucesso }: {
    usuarios: Usuario[];
    onCancelar: () => void;
    onSucesso: () => void;
}) {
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

        const invalidos = { ...validarUnicidade(valores, usuarios), ...validar(valores) };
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
                const porCampo = { ...errosDoProblema(e.problema), ...errosDoConflito(e) };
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
                maxLength={100}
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
                maxLength={150}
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

            <RodapeModal
                onCancelar={onCancelar}
                textoConfirmar="Salvar alterações"
                carregando={enviando}
                textoCarregando="Salvando..."
                confirmarDesabilitado={!valores.role}
            />
        </form>
    );
}

export function ModalCadastroUsuario({ aberto, onFechar, onCadastrado, usuarios = [] }: {
    aberto: boolean; onFechar: () => void; onCadastrado: () => void;
    /** Usuários já cadastrados, para avisar sobre matrícula ou e-mail repetidos antes de enviar. */
    usuarios?: Usuario[];
}) {
    return (
        <ModalBase aberto={aberto} onFechar={onFechar} titulo="Cadastrar usuário" subtitulo="Administrador - Usuários">
            <Formulario usuarios={usuarios} onCancelar={onFechar} onSucesso={onCadastrado} />
        </ModalBase>
    );
}
