export function gerarDias(mes: Date) {
    const ano = mes.getFullYear();
    const m = mes.getMonth();
    const vazios = mes.getDay();
    const diasNoMes = new Date(ano, m + 1, 0).getDate();
    const total = Math.ceil((vazios + diasNoMes) / 7) * 7;

    return Array.from({ length: total }, (_, i) => new Date(ano, m, 1 - vazios + i));
}

export function nomeDoMes(mes: Date) {
    const nome = mes.toLocaleDateString("pt-BR", { month: "long" });
    return `${nome[0].toUpperCase()}${nome.slice(1)} ${mes.getFullYear()}`;
}

export const chaveDia = (d: Date | string) => {
    if (d instanceof Date) {
        const ano = d.getFullYear();
        const mes = String(d.getMonth() + 1).padStart(2, "0");
        const dia = String(d.getDate()).padStart(2, "0");
        return `${ano}-${mes}-${dia}`;
    }
    const date = new Date(d);
    if (isNaN(date.getTime())) return "Invalid Date";
    return date.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
};