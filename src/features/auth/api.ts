export async function login(credenciais: Record<string, FormDataEntryValue>): Promise<boolean> {
    const res = await fetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credenciais),
    });
    return res.ok;
}

export async function logout(): Promise<boolean> {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    return res.ok;
}
