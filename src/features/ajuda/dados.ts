/** Categorias de perguntas frequentes */
export type Categoria = "reservas" | "aprovacoes" | "conta-acesso" | "salas-dispositivos";

export type CorBadge = "cinza" | "azul" | "branco";

export interface BadgeFluxo {
    label: string;
    cor: CorBadge;
}

export interface Pergunta {
    id: number;
    categoria: Categoria;
    categoriaLabel: string;
    titulo: string;
    resposta: string;
    badges?: BadgeFluxo[];
}

export const CATEGORIAS: { valor: Categoria | "todas"; label: string }[] = [
    { valor: "todas", label: "Todas" },
    { valor: "reservas", label: "Reservas" },
    { valor: "aprovacoes", label: "Aprovações" },
    { valor: "conta-acesso", label: "Conta e acesso" },
    { valor: "salas-dispositivos", label: "Salas e dispositivos" },
];

/** As 3 perguntas mais feitas — exibidas em destaque */
export const MAIS_PERGUNTADAS: Pergunta[] = [
    {
        id: 1,
        categoria: "reservas",
        categoriaLabel: "Reservas",
        titulo: "Como faço uma reserva de sala ou dispositivo?",
        resposta:
            "Na tela de Calendário Reservas, selecione o tipo de reserva (sala ou dispositivo) no painel lateral direito. " +
            "Escolha a data, o horário de início e fim, e o item desejado. Depois clique em \"Reservar\". " +
            "A reserva será criada e, dependendo do seu perfil, poderá ficar pendente de aprovação.",
    },
    {
        id: 2,
        categoria: "aprovacoes",
        categoriaLabel: "Aprovações",
        titulo: "Por que minha reserva está como pendente?",
        resposta:
            "Toda reserva passa por aprovação antes de ser confirmada. Reservas de usuários SENAI começam em Pendente SENAI, seguem para " +
            "Pendente WEG e então são aprovadas. Se foi criada pelo gerenciador de reservas, já começa em Pendente WEG. Se foi criada por " +
            "um usuário WEG, já nasce aprovada.",
        badges: [
            { label: "Pendente SENAI", cor: "cinza" },
            { label: "Pendente WEG", cor: "azul" },
            { label: "Aprovada", cor: "branco" },
        ],
    },
    {
        id: 3,
        categoria: "reservas",
        categoriaLabel: "Reservas",
        titulo: "Posso cancelar uma reserva?",
        resposta:
            "Sim, você pode cancelar uma reserva que ainda não ocorreu. Acesse \"Minhas Reservas\", encontre a reserva desejada " +
            "e clique em \"Cancelar\". Reservas que já passaram da data e hora de início não podem ser canceladas.",
    },
];

/** Outras dúvidas — exibidas em grid */
export const OUTRAS_DUVIDAS: Pergunta[] = [
    {
        id: 4,
        categoria: "reservas",
        categoriaLabel: "Reservas",
        titulo: "Com quanta antecedência preciso reservar?",
        resposta:
            "Não existe antecedência mínima. A única regra é não agendar uma data ou " +
            "horário que já passou.",
    },
    {
        id: 5,
        categoria: "aprovacoes",
        categoriaLabel: "Aprovações",
        titulo: "Vou ser avisado quando a reserva for aprovada?",
        resposta:
            "Sim. Quando sua reserva mudar de status (aprovada, recusada ou cancelada), " +
            "o status será atualizado na tela de Minhas Reservas e você poderá acompanhar a evolução.",
    },
    {
        id: 6,
        categoria: "conta-acesso",
        categoriaLabel: "Conta e acesso",
        titulo: "Recebi uma senha por e-mail. E agora?",
        resposta:
            "No primeiro acesso, entre com o e-mail e a senha recebida. O sistema pedirá que você crie uma nova senha. " +
            "A partir daí, utilize sempre a senha que você escolheu.",
    },
    {
        id: 7,
        categoria: "conta-acesso",
        categoriaLabel: "Conta e acesso",
        titulo: "Esqueci minha senha. Como recupero?",
        resposta:
            "Na tela de login, clique em \"Esqueci minha senha\". Informe seu e-mail cadastrado " +
            "e siga as instruções enviadas para redefinir sua senha.",
    },
    {
        id: 8,
        categoria: "conta-acesso",
        categoriaLabel: "Conta e acesso",
        titulo: "O que é a identificação de acesso?",
        resposta:
            "A identificação de acesso é o seu e-mail cadastrado pelo administrador do sistema. " +
            "Ele é usado para fazer login na plataforma.",
    },
    {
        id: 9,
        categoria: "aprovacoes",
        categoriaLabel: "Aprovações",
        titulo: "Quem aprova as reservas?",
        resposta:
            "Reservas de usuários SENAI são aprovadas primeiro pelo MANAGEMENT (gestão SENAI) e depois por um usuário WEG. " +
            "Reservas criadas diretamente pelo MANAGEMENT precisam apenas da aprovação WEG.",
    },
    {
        id: 10,
        categoria: "salas-dispositivos",
        categoriaLabel: "Salas e dispositivos",
        titulo: "Como vejo quais horários estão livres?",
        resposta:
            "No calendário de reservas, selecione uma sala e uma data. O sistema mostrará os horários já ocupados " +
            "e os disponíveis para agendamento.",
    },
    {
        id: 11,
        categoria: "salas-dispositivos",
        categoriaLabel: "Salas e dispositivos",
        titulo: "Como cadastrar um novo dispositivo?",
        resposta:
            "Apenas usuários com perfil de gerenciamento (MANAGEMENT ou WEG) podem cadastrar dispositivos. " +
            "O cadastro é feito pelo painel de administração de dispositivos.",
    },
];
