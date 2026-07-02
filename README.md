# Inventário

Sistema web de controle de produtos em estoque, com login, dados persistidos no Supabase e cadastro automático de produtos via scan + IA.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres + Auth) via `@supabase/ssr`
- OpenAI (`gpt-4o-mini`) para identificar produtos a partir de um código escaneado ou de uma foto
- `html5-qrcode` para leitura de código de barras/QR pela câmera do navegador

## Configuração

1. Crie um projeto Supabase (na Cloudfy ou onde preferir) e abra o **SQL Editor**.
2. Rode o script [`supabase/schema.sql`](supabase/schema.sql) para criar a tabela `inventario_produtos`, o trigger de `updated_at` e as policies de Row Level Security. O prefixo `inventario_` identifica que as tabelas pertencem a este sistema, útil se o projeto Supabase for compartilhado com outras aplicações.
3. Copie `.env.local.example` para `.env.local`:

   ```bash
   cp .env.local.example .env.local
   ```

4. Preencha no `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` — em Project Settings → API do seu Supabase.
   - `OPENAI_API_KEY` — gere em [platform.openai.com/api-keys](https://platform.openai.com/api-keys). Sem essa chave, o cadastro manual de produtos continua funcionando normalmente; só o "Escanear produto" fica indisponível (mostra um erro claro pedindo a chave).

5. Instale as dependências e rode o projeto:

   ```bash
   npm install
   npm run dev
   ```

6. Acesse [http://localhost:3000](http://localhost:3000). Como todas as rotas exigem login, use a tela de "Criar conta" para gerar o primeiro usuário (por padrão o Supabase Auth já libera o login sem confirmação de email; se você habilitou confirmação por email no seu projeto, confirme o email antes de entrar).

## Funcionalidades

- Login/logout com Supabase Auth (rotas protegidas por `src/proxy.ts`).
- Cadastro de produtos com: produto, quantidade, estado, setor, responsável e observação (o `id` é numerado automaticamente pelo banco).
- **Escanear produto**: usa a câmera para ler um código de barras/QR, ou permite tirar uma foto do item. A OpenAI identifica o produto e o item já é criado automaticamente no inventário — a página de edição abre em seguida com um aviso para revisar os campos (a IA pode errar o nome, setor, responsável etc. ficam em branco para você preencher).
- Listagem com busca por produto, setor ou responsável, e cards com métricas rápidas (total de produtos, itens em estoque, itens que precisam de atenção).
- Edição e exclusão de itens do inventário.

## Estrutura

- `src/lib/supabase/` — clientes Supabase para browser, server components e middleware.
- `src/lib/openai.ts` — cliente OpenAI usado pelo scan.
- `src/proxy.ts` — protege as rotas exigindo sessão autenticada (convenção "proxy" do Next.js 16, antigo `middleware.ts`).
- `src/app/login/` — tela de login/cadastro e server actions de autenticação.
- `src/app/(app)/layout.tsx` — shell do app (sidebar, topbar mobile, logout).
- `src/app/(app)/page.tsx` — dashboard com a listagem do inventário.
- `src/app/(app)/produtos/` — server actions de CRUD, formulário de produto e o scanner (`produtos/scanear/`).
- `supabase/schema.sql` — schema SQL para rodar no Supabase.

## Notas sobre o scan

- A leitura de câmera (`getUserMedia`) exige HTTPS (ou `localhost`) — funciona em produção normalmente se o domínio tiver certificado válido.
- Se a câmera não estiver disponível/permitida, a tela de scan sempre oferece um campo para digitar o código manualmente.
- O modelo usado é o `gpt-4o-mini` (suporta texto e imagem); pode ser trocado em [`src/app/(app)/produtos/scan-actions.ts`](<src/app/(app)/produtos/scan-actions.ts>) caso queira usar outro modelo da OpenAI.
