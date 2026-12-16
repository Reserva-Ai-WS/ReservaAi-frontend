# Reserva Aí — Front-end (ReservaAi-frontend)

O **Reserva Aí** é o sistema de reserva das **salas** do CentroWEG e de **dispositivos** (tablets, notebooks e fones de ouvido) para as equipes WEG e SENAI. Os usuários solicitam reservas, os responsáveis aprovam ou recusam, e as reservas aprovadas aparecem num calendário compartilhado. Cada decisão é avisada por e-mail.

O sistema é dividido em dois repositórios:

| Repositório | O que contém |
|---|---|
| [ReservaAi-core](https://github.com/Reserva-Ai-WS/ReservaAi-core) | API REST (Java + Spring Boot) e o `compose.yaml` que sobe o sistema inteiro |
| [ReservaAi-frontend](https://github.com/Reserva-Ai-WS/ReservaAi-frontend) | Interface web (Next.js) |

**Este repositório é o front-end:** a interface web usada no navegador. Ele não funciona sozinho; precisa da API do [ReservaAi-core](https://github.com/Reserva-Ai-WS/ReservaAi-core) rodando.

## Sumário

1. [Rodar o sistema completo (Docker)](#1-rodar-o-sistema-completo-docker)
2. [Usuários de teste](#2-usuários-de-teste)
3. [Perfis e fluxo de aprovação](#3-perfis-e-fluxo-de-aprovação)
4. [Desenvolvimento](#4-desenvolvimento)
5. [Variáveis de ambiente](#5-variáveis-de-ambiente)
6. [Tecnologias e estrutura](#6-tecnologias-e-estrutura)
7. [Como o front conversa com a API](#7-como-o-front-conversa-com-a-api)
8. [Produção](#8-produção)
9. [Problemas comuns](#9-problemas-comuns)

## 1. Rodar o sistema completo (Docker)

É o jeito recomendado para usar ou testar o sistema. Sobe o banco PostgreSQL, a API e o front-end de uma vez. **Não precisa de Java, Node nem AWS**, só do [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado.

Abra o terminal na pasta onde quer instalar e rode **um** comando:

```bash
# Windows (CMD ou PowerShell)
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/Reserva-Ai-WS/ReservaAi-core/main/iniciar.ps1 | iex"

# Linux, macOS ou Git Bash
curl -fsSL https://raw.githubusercontent.com/Reserva-Ai-WS/ReservaAi-core/main/iniciar.sh | bash
```

O script faz tudo sozinho:

1. Abre o Docker Desktop, se estiver fechado, e espera ele ficar pronto.
2. Procura uma instalação anterior (pasta `reservaai` na pasta atual ou na sua pasta de usuário). Se encontrar, **atualiza o `compose.yaml` dela**; se não, cria a pasta `reservaai` na pasta atual e baixa o `compose.yaml`. Se não tiver permissão para gravar ali (por exemplo, em `C:\Windows\System32`), cria em `C:\Users\<seu usuário>\reservaai`. Dentro do repositório ReservaAi-core, usa o `compose.yaml` do próprio repositório.
3. Escolhe as portas: front na **3000** (ou **3001**, se estiver em uso), API na **8081** (ou **8082**) e banco a partir da **5433**.
4. Baixa as imagens mais novas, **recria os containers** (se já existirem, são atualizados, e os dados do banco são mantidos), espera a API ficar pronta e abre o navegador.

No final, ele mostra os endereços:

| Serviço | Endereço no seu computador |
|---|---|
| Aplicação (front-end) | http://localhost:3000 (ou 3001) |
| API | http://localhost:8081/api/v1 (ou 8082) |
| Swagger UI (documentação da API) | http://localhost:8081/swagger-ui.html (mesma porta da API) |
| Banco PostgreSQL | `localhost:5433` (banco, usuário e senha: `reservaai`) |

Para **atualizar** o sistema para a versão mais nova, ou subir de novo depois, basta rodar o mesmo comando.

Na primeira vez que o Docker Desktop é aberto, ele pode pedir para aceitar os termos de uso. Aceite e rode o comando de novo.

Comandos úteis (rode na pasta `reservaai`):

```bash
docker compose logs -f backend   # ver os logs da API
docker compose down              # parar (os dados continuam salvos)
docker compose down -v           # parar e apagar todos os dados do banco
```

No Docker, os e-mails são enviados de verdade pela conta da equipe, e os links apontam para a porta em que o front subiu. Para só ver os e-mails no log da API (com o corpo, incluindo senhas provisórias e códigos), crie na pasta `reservaai` um arquivo `.env` com `MAIL_ENABLED=false` antes de subir.

### Porta ocupada

O script resolve isso sozinho: se a **3000** estiver em uso, o front sobe na **3001**; se a **8081** estiver em uso, a API sobe na **8082**. Se as duas opções estiverem ocupadas, ele avisa e não sobe.

Sem o script, o `docker compose up -d` usa sempre as portas **3000**, **8081** e **5433**, e falha com `ports are not available` se alguma estiver em uso. Nesse caso, escolha as portas manualmente com `FRONT_PORT`, `API_PORT` e `DB_PORT`:

```bash
$env:FRONT_PORT=3001; $env:API_PORT=8082; docker compose up -d   # PowerShell
FRONT_PORT=3001 API_PORT=8082 docker compose up -d               # Bash
```

Trocar essas portas não exige mudança no código: entre os containers, o front sempre acessa `backend:8081` e a API sempre acessa `db:5432`.

As imagens são publicadas automaticamente no Docker Hub (`viniciuszick08/reservaai-core` e `viniciuszick08/reservaai-frontend`) a cada push na branch `develop`.

## 2. Usuários de teste

O perfil `local` (sempre ligado no `compose.yaml`) cria estes usuários automaticamente, todos com a senha **`Senha@123`** e sem troca de senha obrigatória. O login aceita o e-mail ou a matrícula.

| Perfil | E-mail | Matrícula |
|---|---|---|
| `ADMIN` | admin@reservaai.local | 10001 |
| `WEG` | weg@reservaai.local | 10002 |
| `MANAGEMENT` | gestor@reservaai.local | 10003 |
| `SENAI` | senai@reservaai.local | 10004 |

Para ver o fluxo completo: entre como **WEG** e cadastre uma sala; entre como **SENAI** e solicite uma reserva dessa sala; aprove como **MANAGEMENT** e depois como **WEG**. A reserva passa a aparecer no calendário.

## 3. Perfis e fluxo de aprovação

| Perfil | O que pode fazer | Telas |
|---|---|---|
| `ADMIN` | Cadastra e remove usuários | Usuários |
| `WEG` | Cadastra e altera salas, gerencia dispositivos e dá a aprovação final de todas as reservas de sala | Calendário, Minhas reservas, Aprovações, Salas e Dispositivos |
| `MANAGEMENT` | Gerencia dispositivos e faz a primeira aprovação das reservas de sala feitas por usuários SENAI | Calendário, Minhas reservas, Aprovações e Dispositivos |
| `SENAI` | Solicita reservas de sala e de dispositivos | Calendário, Solicitar reserva e Minhas reservas |

Toda reserva de sala termina com a aprovação do WEG. O ponto de partida depende de quem cria:

```
SENAI       → MANAGEMENT aprova → WEG aprova → aprovada
MANAGEMENT  →                     WEG aprova → aprovada
WEG         →                                  aprovada na hora
```

Na recusa, o motivo é obrigatório. Pré-aprovação, aprovação, recusa e cancelamento são avisados por e-mail.

Reservas de dispositivo não passam por aprovação: são aprovadas na hora, se houver unidades livres no período.

Regras das reservas:

- Somente de segunda a sexta, entre 07:30 e 21:45, com início e término no mesmo dia.
- Não é possível reservar data ou horário que já passou (não existe antecedência mínima).
- Salas e dispositivos com reservas ativas não podem ser removidos.
- Matrícula de usuário e número de série de dispositivo têm exatamente 5 números.
- Novos usuários recebem uma senha provisória por e-mail e precisam trocá-la no primeiro acesso.

## 4. Desenvolvimento

Para alterar o código do front-end, rode o Next.js pelo Node usando a API e o banco do Docker.

**Pré-requisitos:** Node.js 20.9 ou superior (confira com `node -v`; o npm já vem junto), Git e Docker Desktop.

1. Suba só o banco e a API, na pasta onde está o `compose.yaml` (veja a seção 1). Se você já roda a API pelo Maven, pule este passo:

   ```bash
   docker compose up -d db backend
   ```

2. Clone o repositório e entre na pasta:

   ```bash
   git clone https://github.com/Reserva-Ai-WS/ReservaAi-frontend.git
   cd ReservaAi-frontend
   ```

3. Instale as dependências:

   ```bash
   npm install
   ```

4. Crie o arquivo `.env.local` na raiz com o endereço da API:

   ```
   API_URL=http://localhost:8081/api/v1
   ```

   Se você mudou a `API_PORT` do Docker, use a mesma porta aqui.

5. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

6. Abra **http://localhost:3000**. Você será levado à tela de login.

Comandos:

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (porta 3000) |
| `npm test` | Roda os testes (Jest) |
| `npm run test:watch` | Testes em modo observação |
| `npm run test:coverage` | Roda os testes e gera o relatório de cobertura em `coverage/` (abra `coverage/index.html`). Falha abaixo de 70% de linhas |
| `npm run test:e2e` | Roda os testes de ponta a ponta (Playwright) com o sistema no ar. Veja abaixo |
| `npm run lint` | Verifica o código com o ESLint |
| `npm run build` | Gera a versão de produção |
| `npm start` | Executa a versão gerada pelo `build` |
| `docker build -t reservaai-frontend .` | Gera a imagem Docker localmente |

O CI roda lint, checagem de tipos, testes com cobertura e build a cada push ou pull request para `main` e `develop`. O relatório de cobertura fica nos artefatos da execução (`jest-coverage-report`) e o resumo aparece na página da execução no GitHub Actions.

### Testes de ponta a ponta (Playwright)

Testam no navegador o login, o logout, os redirecionamentos por perfil e a página 404, usando os usuários de teste da seção 2. Precisam do sistema completo no ar.

1. Na primeira vez, instale o Playwright e o navegador:

   ```bash
   npm install -D @playwright/test
   npx playwright install chromium
   ```

2. Suba o sistema (seção 1) ou rode o back-end com o perfil `local` e o front com `npm run dev`.
3. Rode os testes:

   ```bash
   npm run test:e2e
   ```

   Por padrão os testes acessam `http://localhost:3000`. Para outro endereço, defina `E2E_BASE_URL` (por exemplo, `E2E_BASE_URL=http://localhost:3001`). O relatório fica em `playwright-report/`.

## 5. Variáveis de ambiente

Lidas do arquivo `.env.local` na raiz. Esse arquivo não vai para o Git; depois de alterá-lo, reinicie o `npm run dev`. No Docker, o `compose.yaml` já define a variável.

| Variável | Quando usar | Descrição |
|---|---|---|
| `API_URL` | Sempre | Endereço da API, terminando em `/api/v1` e sem barra no final. Desenvolvimento: `http://localhost:8081/api/v1`. Docker: `http://backend:8081/api/v1` |

## 6. Tecnologias e estrutura

- Next.js 16 (App Router) e React 19
- TypeScript
- Tailwind CSS 4, shadcn/ui e Radix UI
- Jest e Testing Library

```
src/
├── app/
│   ├── (public)/login      Tela de login
│   ├── (app)/              Telas autenticadas (calendário, minhas reservas, aprovações, salas, dispositivos, usuários)
│   └── api/                Rotas do Next.js que repassam as chamadas à API
├── features/<domínio>/     Componentes, tipos e api.ts de cada área
│                           (aprovacoes, auth, calendario, dispositivos, reservas, salas, usuarios)
├── components/             Componentes visuais compartilhados (ui, form, layout)
├── lib/                    apiFetch, tratamento de erros (problem.ts) e permissões
├── server/                 Funções compartilhadas pelas rotas do Next.js
└── proxy.ts                Redireciona para o login quem não está autenticado
```

## 7. Como o front conversa com a API

O navegador nunca acessa a API diretamente. Ele chama as rotas do próprio Next.js (`/api/*`), que repassam a requisição à API com o token do usuário, guardado em cookie:

```
Navegador → /api/* (rotas do Next.js) → API do ReservaAi-core
```

Na prática: o componente chama a função do `api.ts` da sua feature, que chama `/api/*`. A rota em `src/app/api` confere o perfil do usuário e repassa à API pelo `apiFetch`. Os erros da API chegam em JSON com `status`, `error`, `message`, `path`, `dateAndTime` e, nos erros de validação, a lista `errors` com o campo e a mensagem de cada problema. O `src/lib/problem.ts` converte essa resposta para o formato usado pelas telas.

Os nomes das rotas do front são em português e os da API em inglês: `/api/salas` → `/rooms`, `/api/dispositivos` → `/devices`, `/api/reservas/**` → `/reserves/**`.

## 8. Produção

O front está publicado no **Cloudflare** (Workers, com `@opennextjs/cloudflare`), com deploy automático pelo Workers Builds a partir da branch `main`. O comando de deploy é `npx opennextjs-cloudflare deploy` e o de versão é `npx opennextjs-cloudflare upload`. A variável `API_URL` aponta para a API de produção.

## 9. Problemas comuns

- **`error during connect` ou `docker_engine` ao rodar o Docker:** o Docker Desktop não está aberto. Suba pelo script, que abre o Docker sozinho, ou abra o Docker Desktop e espere aparecer "Engine running".
- **`port is already allocated` ou `ports are not available`:** a porta já está em uso. Suba pelo script ou veja [Porta ocupada](#porta-ocupada).
- **O login falha logo depois do `docker compose up`:** a API ainda está iniciando. Espere uns 30 segundos ou acompanhe com `docker compose logs -f backend`.
- **"Não foi possível conectar ao servidor" no `npm run dev`:** a API não está rodando ou o `API_URL` do `.env.local` está errado. Confira com `docker compose ps` e veja se a porta é a mesma da API (padrão `8081`).
- **Mudei o `.env.local` e nada mudou:** pare e rode `npm run dev` de novo.
- **Porta 3000 ocupada no `npm run dev`:** se o front do Docker estiver rodando, pare-o com `docker compose stop frontend`, ou rode `npm run dev -- -p 3001`.
