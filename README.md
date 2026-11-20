# Reserva Aí — Front-end

Interface web do **Reserva Aí**, sistema de reserva de **salas** e **dispositivos** (tablets, notebooks e fones de ouvido). Permite visualizar o calendário de reservas aprovadas, solicitar reservas, acompanhar as próprias, aprovar ou recusar pedidos e administrar usuários, salas e dispositivos, conforme o perfil de cada pessoa.

O back-end está em outro repositório: **ReservaAi-core**. O front-end **precisa dele rodando** para funcionar.

O jeito mais fácil de rodar tudo (banco, back-end e front-end) é com Docker, como mostra a seção abaixo. O passo a passo com Node só é necessário para quem vai desenvolver o front.

## Tecnologias

- Next.js 16 (App Router) e React 19
- TypeScript
- Tailwind CSS 4, shadcn/ui e Radix UI
- Jest e Testing Library (testes)

## Como funciona

O navegador nunca fala direto com o back-end. As chamadas passam por rotas do próprio Next.js (`src/app/api/**`), que repassam a requisição ao back-end com o token do usuário (guardado em cookie):

```
Navegador → /api/* (rotas do Next.js) → API Spring Boot
```

## Rodando com Docker (recomendado)

Sobe o PostgreSQL, o back-end e o front-end de uma vez. Só precisa do **Docker Desktop** aberto, com o aviso "Engine running".

```bash
mkdir reservaai
cd reservaai
curl.exe -O https://raw.githubusercontent.com/Reserva-Ai-WS/ReservaAi-core/develop/compose.yaml
docker compose up -d
```

No Linux ou macOS, troque `curl.exe` por `curl`. Aguarde uns 30 segundos e abra **http://localhost:3000**.

A imagem deste front-end é publicada automaticamente no Docker Hub (`viniciuszick08/reservaai-frontend`) a cada push na `develop`. O `compose.yaml` e os comandos úteis estão no README do **ReservaAi-core**.

## Rodando para desenvolvimento (Node)

### Pré-requisitos

- **Node.js 20.9 ou superior** (recomendado a versão LTS atual). Confira com `node -v`.
- **npm** (já vem com o Node)
- **Git**
- O **back-end rodando**. O mais simples é subir só o banco e a API com o `compose.yaml` do ReservaAi-core:

  ```bash
  docker compose up -d db backend
  ```

### Passo a passo

1. Clone o repositório:

   ```bash
   git clone https://github.com/Reserva-Ai-WS/ReservaAi-frontend.git
   ```

2. Entre na pasta criada:

   ```bash
   cd ReservaAi-frontend
   ```

3. Instale as dependências:

   ```bash
   npm install
   ```

4. Crie o arquivo `.env.local` na raiz do projeto com o endereço do back-end:

   ```
   API_URL=http://localhost:8081/api/v1
   ```

   O endereço deve terminar em `/api/v1`, sem barra no final.

5. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

6. Abra **http://localhost:3000** no navegador. Se a porta 3000 estiver ocupada, o terminal mostra a URL certa. Você será levado à tela de login.

## Primeiro acesso

Com o Docker (perfil `local` do back-end), estes usuários já são criados automaticamente, todos com a senha `Senha@123`:

| Perfil | E-mail |
|---|---|
| ADMIN | admin@reservaai.local |
| WEG | weg@reservaai.local |
| MANAGEMENT | gestor@reservaai.local |
| SENAI | senai@reservaai.local |

Sugestão para ver tudo funcionando: entre como **WEG**, cadastre uma sala, solicite uma reserva com o usuário **SENAI** e aprove com o **WEG** ou **MANAGEMENT**. A reserva aprovada aparece no calendário.

## O que cada perfil vê

| Perfil | Acesso |
|---|---|
| `ADMIN` | Cadastro e remoção de usuários |
| `WEG` | Calendário, minhas reservas, aprovações, cadastro de salas e dispositivos |
| `MANAGEMENT` | Calendário, minhas reservas, aprovações e dispositivos |
| `SENAI` | Calendário, solicitar reservas e minhas reservas |

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (porta 3000) |
| `npm run build` | Gera a versão de produção |
| `npm start` | Executa a versão gerada pelo `build` |
| `npm test` | Roda os testes |
| `npm run test:watch` | Testes em modo observação |
| `npm run lint` | Verifica o código com o ESLint |
| `docker build -t reservaai-frontend .` | Gera a imagem Docker localmente |

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `API_URL` | Sim | URL base da API do back-end, incluindo `/api/v1`. No Docker é `http://backend:8081/api/v1` (já definida no `compose.yaml`) |

O arquivo `.env.local` não vai para o Git. Depois de alterá-lo, reinicie o `npm run dev`.

## Estrutura do projeto

```
src/
├── app/
│   ├── (public)/login        Tela de login
│   ├── (app)/                Páginas autenticadas (calendário, minhas reservas, aprovações, usuários)
│   └── api/                  Rotas do Next.js que repassam as chamadas ao back-end
├── features/<domínio>/       Componentes, tipos e api.ts de cada área
│                             (aprovacoes, auth, calendario, dispositivos, reservas, salas, usuarios)
├── components/               Componentes visuais compartilhados (ui, form, layout)
├── lib/                      Tratamento de erros (problem.ts), apiFetch e permissões
└── server/                   Funções compartilhadas pelas rotas do Next.js
```

Padrão de camadas: o componente chama a função do `api.ts` da sua feature, que chama `/api/*`. A rota em `app/api` valida o perfil e repassa ao back-end. Erros da API chegam como `ApiError` (formato RFC 7807).

## Problemas comuns

- **`error during connect` / `docker_engine` ao rodar o Docker:** o Docker Desktop não está aberto. Abra e espere o "Engine running".
- **Login falha logo depois do `docker compose up`:** a API leva uns 30 segundos para subir. Acompanhe com `docker compose logs -f backend`.
- **Login falha ou aparece "Não foi possível conectar ao servidor" (modo Node):** confira se o back-end está rodando e se `API_URL` aponta para `http://localhost:8081/api/v1`.
- **Mudei o `.env.local` e nada mudou:** pare e rode `npm run dev` de novo.
- **Porta 3000 ocupada:** rode `npm run dev -- -p 3001`.
