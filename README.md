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
- Cadastro de produtos com: produto, quantidade, estado, categoria, estoque mínimo, setor, responsável e observação (o `id` é numerado automaticamente pelo banco).
- **Escanear produto**: usa a câmera para ler um código de barras/QR, ou permite tirar uma foto do item. A OpenAI identifica o produto e o item já é criado automaticamente no inventário — a página de edição abre em seguida com um aviso para revisar os campos. Etiquetas geradas pelo próprio sistema (`INV-<id>`) abrem o produto direto, sem gastar chamada de IA.
- **Etiqueta QR por produto**: cada produto tem uma etiqueta com QR code própria (`/produtos/[id]/etiqueta`), pronta para imprimir e colar no item físico — escanear depois abre o produto direto.
- **Histórico de movimentações**: toda criação, edição, ajuste de quantidade e exclusão fica registrada com data e usuário, visível no dashboard ("Atividade recente") e na página de cada produto.
- **Estoque mínimo e alertas**: defina uma quantidade mínima por produto; abaixo dela o item aparece marcado como "estoque baixo" na listagem e conta no card de alerta do dashboard.
- **Categorias e filtros**: campo de categoria (com sugestões das já usadas) e filtros por categoria/estado no dashboard, além da busca por texto.
- **Exportar CSV**: exporta a lista filtrada atual para uma planilha (`;` como separador, compatível com Excel PT-BR).
- Ajuste rápido de quantidade (+/-) direto na listagem, com atualização otimista.
- Dark mode (persistido em cookie) e layout responsivo com menu em gaveta no mobile.

## Estrutura

- `src/lib/supabase/` — clientes Supabase para browser, server components e middleware.
- `src/lib/openai.ts` — cliente OpenAI usado pelo scan.
- `src/lib/theme.ts` / `src/lib/theme-server.ts` — tipos e leitura do cookie de tema (dark/light).
- `src/proxy.ts` — protege as rotas exigindo sessão autenticada (convenção "proxy" do Next.js 16, antigo `middleware.ts`).
- `src/app/login/` — tela de login/cadastro e server actions de autenticação.
- `src/app/(app)/layout.tsx` + `app-shell.tsx` — shell do app (sidebar, drawer mobile, tema, logout).
- `src/app/(app)/page.tsx` — dashboard: listagem, filtros, estatísticas e atividade recente.
- `src/app/(app)/produtos/` — server actions de CRUD, formulário, scanner (`scanear/`) e exportação CSV (`exportar/`).
- `src/app/(app)/produtos/movimentacoes.ts` — helper que registra o histórico de auditoria.
- `src/app/produtos/[id]/etiqueta/` — página de etiqueta/QR imprimível (fora do shell do app, de propósito).
- `supabase/schema.sql` — schema SQL para rodar no Supabase (idempotente — pode rodar de novo com segurança).

## Notas sobre o scan

- A leitura de câmera (`getUserMedia`) exige HTTPS (ou `localhost`) — funciona em produção normalmente se o domínio tiver certificado válido.
- Se a câmera não estiver disponível/permitida, a tela de scan sempre oferece um campo para digitar o código manualmente.
- O modelo usado é o `gpt-4o-mini` (suporta texto e imagem); pode ser trocado em [`src/app/(app)/produtos/scan-actions.ts`](<src/app/(app)/produtos/scan-actions.ts>) caso queira usar outro modelo da OpenAI.
