export function gerarDias(mes: Date) {
    const ano = mes.getFullYear();
    const m = mes.getMonth();
    const vazios = mes.getDay(); // dias antes do dia 1
    const diasNoMes = new Date(ano, m + 1, 0).getDate();
    const total = Math.ceil((vazios + diasNoMes) / 7) * 7;

    return Array.from({ length: total }, (_, i) => new Date(ano, m, 1 - vazios + i));
}

export function nomeDoMes(mes: Date) {
    const nome = mes.toLocaleDateString("pt-BR", { month: "long" });
    return `${nome[0].toUpperCase()}${nome.slice(1)} ${mes.getFullYear()}`;
}

export const chaveDia = (d: Date | string) =>
    new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });