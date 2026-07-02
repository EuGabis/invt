-- Execute este script no SQL Editor do seu projeto Supabase.
-- Todas as tabelas/funções/policies usam o prefixo "inventario_" para
-- ficar claro que pertencem ao sistema de inventário (útil em projetos
-- Supabase compartilhados com outros sistemas).

create table if not exists public.inventario_produtos (
  id bigint generated always as identity primary key,
  produto text not null,
  quantidade integer not null default 0,
  estado text not null default 'Novo',
  setor text,
  responsavel text,
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.inventario_produtos is 'Itens do inventário de produtos da empresa.';

-- Mantém updated_at sempre atualizado.
create or replace function public.inventario_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists inventario_set_produtos_updated_at on public.inventario_produtos;
create trigger inventario_set_produtos_updated_at
  before update on public.inventario_produtos
  for each row
  execute function public.inventario_set_updated_at();

-- Row Level Security: qualquer usuário autenticado pode ler/gravar.
-- Ajuste as policies se precisar restringir por papel/empresa no futuro.
alter table public.inventario_produtos enable row level security;

drop policy if exists "inventario: autenticados podem ler produtos" on public.inventario_produtos;
create policy "inventario: autenticados podem ler produtos"
  on public.inventario_produtos for select
  to authenticated
  using (true);

drop policy if exists "inventario: autenticados podem inserir produtos" on public.inventario_produtos;
create policy "inventario: autenticados podem inserir produtos"
  on public.inventario_produtos for insert
  to authenticated
  with check (true);

drop policy if exists "inventario: autenticados podem atualizar produtos" on public.inventario_produtos;
create policy "inventario: autenticados podem atualizar produtos"
  on public.inventario_produtos for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "inventario: autenticados podem excluir produtos" on public.inventario_produtos;
create policy "inventario: autenticados podem excluir produtos"
  on public.inventario_produtos for delete
  to authenticated
  using (true);
