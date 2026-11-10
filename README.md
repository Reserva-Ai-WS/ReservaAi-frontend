# Reserva Aí — Front-end

Interface web do **Reserva Aí**, sistema de reserva de **salas** e **dispositivos** (tablets, notebooks e fones de ouvido). Permite visualizar o calendário de reservas aprovadas, solicitar reservas, acompanhar as próprias, aprovar ou recusar pedidos e administrar usuários, salas e dispositivos, conforme o perfil de cada pessoa.

O back-end está em outro repositório: **ReservaAi-core**. O front-end **precisa dele rodando** para funcionar.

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

## Pré-requisitos

- **Node.js 20.9 ou superior** (recomendado a versão LTS atual). Confira com `node -v`.
- **npm** (já vem com o Node)
- **Git**
- O **back-end rodando** (veja o README do ReservaAi-core)

## Passo a passo

1. Clone o repositório e entre na pasta:

   ```bash
   git clone https://github.com/<seu-usuario>/ReservaAi-frontend.git
   cd ReservaAi-frontend
   ```

2. Entre na pasta criada:

   ```bash
   git clone https://github.com/<seu-usuario>/ReservaAi-frontend.git
   cd ReservaAi-frontend
   ```

3. Instale as dependências:

   ```bash
   npm install
   ```

4. Crie o arquivo `.env.local` na raiz do projeto com o endereço do back-end:

   ```
   API_URL=http://localhost:8082/api/v1
   ```

   - Use a porta **8082** se o back-end estiver rodando com o perfil `test` (modo local do README do back-end).
   - Use a porta **8081** se estiver rodando o perfil padrão (produção).
   - O endereço deve terminar em `/api/v1`, sem barra no final.

5. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

6. Abra **http://localhost:3000** (Nota: A porta 3000 é o padrão, mas pode variar. Para confirmar a URL exata, verifique a rota disponibilizada no terminal onde o comando de inicialização foi executado) no navegador. Você será levado à tela de login.

## Primeiro acesso

Se o back-end foi iniciado com o perfil `local` (README do back-end), entre com um destes usuários, todos com a senha `Senha@123`:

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

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `API_URL` | Sim | URL base da API do back-end, incluindo `/api/v1` |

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

- **Login falha ou aparece "Não foi possível conectar ao servidor":** confira se o back-end está rodando e se `API_URL` aponta para a porta certa (8082 ou 8081), terminando em `/api/v1`.
- **Mudei o `.env.local` e nada mudou:** pare e rode `npm run dev` de novo.
- **Porta 3000 ocupada:** rode `npm run dev -- -p 3001`.
