export const VERSAO_TERMOS = "1.0";
export const ATUALIZADO_EM = "08/12/2026";

export type DocumentoTermos = "uso" | "privacidade";

export const COOKIES_TERMOS: Record<DocumentoTermos, string> = {
    uso: "reservaai_termos_uso",
    privacidade: "reservaai_privacidade",
};

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365;

const ouvintes = new Set<() => void>();

function lerCookie(nome: string): string | null {
    if (typeof document === "undefined") return null;
    const par = document.cookie.split("; ").find((p) => p.startsWith(`${nome}=`));
    return par ? decodeURIComponent(par.slice(nome.length + 1)) : null;
}

export function foiAceito(documento: DocumentoTermos): boolean {
    return lerCookie(COOKIES_TERMOS[documento]) === VERSAO_TERMOS;
}

export function registrarAceite(documento: DocumentoTermos, aceito: boolean) {
    const nome = COOKIES_TERMOS[documento];
    document.cookie = aceito
        ? `${nome}=${encodeURIComponent(VERSAO_TERMOS)}; path=/; max-age=${UM_ANO_EM_SEGUNDOS}; SameSite=Lax`
        : `${nome}=; path=/; max-age=0; SameSite=Lax`;
    ouvintes.forEach((avisar) => avisar());
}

export function observarAceites(avisar: () => void) {
    ouvintes.add(avisar);
    return () => {
        ouvintes.delete(avisar);
    };
}

export type SecaoTermo = { titulo: string; paragrafos?: string[]; itens?: string[] };

export const TERMOS_DE_USO: SecaoTermo[] = [
    {
        titulo: "1. Sobre o Reserva Aí",
        paragrafos: [
            "O Reserva Aí é a plataforma usada pela WEG e pelo SENAI para reservar salas e dispositivos (como tablets, notebooks e fones de ouvido). Ao acessar o sistema, você concorda com estes Termos de Uso.",
        ],
    },
    {
        titulo: "2. Acesso e conta",
        itens: [
            "O acesso é restrito a pessoas autorizadas, com matrícula ou e-mail institucional.",
            "Suas credenciais são pessoais e intransferíveis. Não compartilhe sua senha com ninguém.",
            "Você é responsável pelas reservas feitas com a sua conta. Se suspeitar de uso indevido, avise a equipe responsável e troque sua senha.",
        ],
    },
    {
        titulo: "3. Regras das reservas",
        itens: [
            "As reservas podem ser feitas em dias úteis, das 07:30 às 21:45 (horário de Brasília).",
            "Algumas reservas precisam de aprovação antes de serem confirmadas.",
            "Cancele com antecedência as reservas que não for usar, para liberar o espaço ou o equipamento para outras pessoas.",
            "Reservar um item não garante prioridade sobre usos institucionais definidos pela coordenação.",
        ],
    },
    {
        titulo: "4. Uso dos espaços e equipamentos",
        itens: [
            "Use salas e dispositivos apenas para atividades acadêmicas ou profissionais.",
            "Devolva os equipamentos no prazo, em bom estado e com os acessórios que os acompanham.",
            "Danos, perdas ou defeitos devem ser informados assim que forem percebidos.",
        ],
    },
    {
        titulo: "5. Condutas não permitidas",
        itens: [
            "Fazer reservas em nome de outra pessoa sem autorização.",
            "Tentar acessar áreas do sistema ou dados para os quais você não tem permissão.",
            "Usar o sistema de forma que prejudique seu funcionamento ou outros usuários.",
        ],
    },
    {
        titulo: "6. Suspensão do acesso",
        paragrafos: [
            "O descumprimento destes termos pode levar ao cancelamento de reservas e à suspensão temporária ou definitiva do acesso, sem prejuízo de outras medidas previstas nas normas internas da WEG e do SENAI.",
        ],
    },
    {
        titulo: "7. Alterações nos termos",
        paragrafos: [
            "Estes termos podem ser atualizados. Quando isso acontecer, você será solicitado a aceitá-los novamente antes de continuar usando o sistema.",
        ],
    },
];

export const POLITICA_DE_PRIVACIDADE: SecaoTermo[] = [
    {
        titulo: "1. Quem trata seus dados",
        paragrafos: [
            "Esta política explica como o Reserva Aí trata seus dados pessoais, de acordo com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).",
        ],
    },
    {
        titulo: "2. Dados que coletamos",
        itens: [
            "Dados de identificação: nome, matrícula ou e-mail institucional e perfil de acesso.",
            "Dados de uso: reservas feitas, aprovadas, recusadas ou canceladas, com datas, horários e finalidade informada.",
            "Dados técnicos: cookies de sessão necessários para manter você conectado e registrar o aceite destes termos.",
        ],
    },
    {
        titulo: "3. Para que usamos",
        itens: [
            "Permitir o seu acesso e identificar quem fez cada reserva.",
            "Organizar, aprovar e controlar o uso de salas e equipamentos.",
            "Garantir a segurança do sistema e apurar uso indevido.",
            "Cumprir obrigações legais e normas internas.",
        ],
    },
    {
        titulo: "4. Compartilhamento",
        paragrafos: [
            "Seus dados são acessados apenas por pessoas autorizadas da WEG e do SENAI que precisam deles para gerenciar as reservas. Não vendemos nem compartilhamos seus dados para fins de publicidade.",
        ],
    },
    {
        titulo: "5. Cookies",
        itens: [
            "Cookie de sessão: mantém você conectado enquanto usa o sistema.",
            "Cookie de perfil: define quais telas e ações você pode acessar.",
            "Cookies de aceite: guardam que você aceitou estes Termos de Uso e esta Política de Privacidade.",
            "Não usamos cookies de rastreamento ou de publicidade.",
        ],
    },
    {
        titulo: "6. Armazenamento e segurança",
        paragrafos: [
            "Seus dados ficam armazenados com medidas de segurança técnicas e administrativas, e são mantidos pelo tempo necessário para as finalidades acima ou pelo prazo exigido por lei.",
        ],
    },
    {
        titulo: "7. Seus direitos",
        itens: [
            "Confirmar se tratamos seus dados e acessá-los.",
            "Corrigir dados incompletos, inexatos ou desatualizados.",
            "Pedir informações sobre com quem seus dados são compartilhados.",
            "Exercer os demais direitos previstos na LGPD, pelos canais oficiais da instituição.",
        ],
    },
];
