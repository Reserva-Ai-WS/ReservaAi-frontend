// app/login/page.tsx

export default function LoginPage() {
    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '300px' }}>
                <h2>Login</h2>

                <input type="email" placeholder="E-mail" required />
                <input type="password" placeholder="Senha" required />

                <button type="submit">Entrar</button>
            </form>
        </div>
    );
}
