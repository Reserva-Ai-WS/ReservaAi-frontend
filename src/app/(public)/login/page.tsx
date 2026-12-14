import {LoginForm} from "@/features/auth/LoginForm";
import { BannerLogin } from "@/components/layout/BannerLogin";

export default function LoginPage() {
    return (
        <main className="min-h-screen grid md:grid-cols-[auto_1fr]">
            <div className="hidden h-screen w-[min(55vw,102.2vh)] md:block">
                <BannerLogin />
            </div>
            <div className="flex items-center justify-center px-6 py-10">
                <div className="w-full max-w-sm">
                    <h1 className="text-3xl font-bold leading-tight text-[#00004D] sm:text-4xl">Bem-vindo ao<br/>Reserva Aí!</h1>
                    <p className="mt-2 text-base text-[#151520]">Acesse sua conta para reservar espaços e equipamentos.<br/>Use sua matrícula ou e-mail institucional!</p>
                    <LoginForm />
                </div>
            </div>
        </main>
    );
}
