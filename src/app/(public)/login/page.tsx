import {LoginForm} from "@/features/auth/LoginForm";

export default function LoginPage() {
    return (
        <main className="flex min-h-screen items-center justify-center">
            <div className="w-full max-w-sm space-y-6">
                <h1 className="text-center text-2xl font-semibold">Reserva Aí</h1>
                <LoginForm />
            </div>
        </main>
    );
}
