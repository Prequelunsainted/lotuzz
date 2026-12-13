-- =====================================================================
-- LOTUZZ · BANCO COMPLETO E SEGURO (13/12/2026)
-- Para um projeto NOVO do Supabase: SQL Editor > New query > colar tudo > Run.
-- Pode rodar de novo sem perder dados (só recria regras e funções).
--
-- O que este arquivo corrige (levantamento de 13/12):
--  S2  As permissões do painel passam a ser conferidas PELO BANCO, tabela por tabela.
--      Login novo, sem linha em usuarios_painel, não acessa nada.
--  S3  O preço é calculado só aqui, a partir dos ITENS do pedido e do cardápio do dia.
--      O que vai para a cozinha é exatamente o que foi cobrado.
--  S4  O token do Mercado Pago fica numa tabela que o painel nunca lê
--      (só grava, por uma função). Só a função "pagamento" (servidor) lê.
--
-- DEPOIS DE RODAR: troque o e-mail no bloco 10 (no fim) e rode só aquele bloco.
-- E no Supabase: Authentication > Sign In / Providers > desligue "Allow new users to sign up".
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- 1) TABELAS ----------
create table if not exists sistema (
  id int primary key default 1 check (id = 1),
  dono_email text not null default ''
);
insert into sistema (id) values (1) on conflict do nothing;

create table if not exists cardapio (
  id int primary key default 1 check (id = 1),
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

create table if not exists pedidos (
  numero      bigserial primary key,
  criado_em   timestamptz not null default now(),
  data        date not null default current_date,
  nome        text not null,
  itens       jsonb not null default '{}'::jsonb,
  qtd_p int not null default 0, qtd_g int not null default 0, qtd_adic int not null default 0,
  qtd_suco int not null default 0, qtd_refri int not null default 0,
  carnes      text[] not null default '{}',
  total       numeric(10,2) not null default 0 check (total >= 0),
  pagamento   text not null default '',
  entrega     text not null default '',
  pago        boolean not null default false,
  status      text not null default 'novo' check (status in ('novo','pronto','entregue','cancelado')),
  origem      text not null default 'site' check (origem in ('site','balcao')),
  impresso    boolean not null default false,
  pg_status   text check (pg_status in ('pendente','aprovado','recusado')),
  pg_id       text,
  pg_token    uuid not null default gen_random_uuid()
);
create index if not exists pedidos_data_idx on pedidos (data);

create table if not exists despesas (
  id bigserial primary key,
  data date not null default current_date,
  descricao text not null check (char_length(descricao) <= 200),
  valor numeric(10,2) not null check (valor >= 0)
);

create table if not exists config_privada (
  id int primary key default 1 check (id = 1),
  custos jsonb not null default '{"P":8,"G":11,"A":2.5,"S":2,"R":3.5,"T":2}'
);
insert into config_privada (id) values (1) on conflict do nothing;

-- pagamento: a parte que o painel vê (sem o token)
create table if not exists pagamento_config (
  id int primary key default 1 check (id = 1),
  ativo boolean not null default false,
  aceita_pix boolean not null default true,
  aceita_cartao boolean not null default true,
  aceita_entrega boolean not null default true,
  tem_token boolean not null default false,
  token_fim text not null default '',      -- só os 4 últimos caracteres, para a tela
  token_teste boolean not null default false,
  atualizado_em timestamptz not null default now()
);
insert into pagamento_config (id) values (1) on conflict do nothing;

-- S4: o token em si. RLS ligado e NENHUMA regra: só o servidor (service role) lê.
create table if not exists pagamento_segredo (
  id int primary key default 1 check (id = 1),
  access_token text not null default ''
);
insert into pagamento_segredo (id) values (1) on conflict do nothing;

create table if not exists usuarios_painel (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null default '' check (char_length(nome) <= 60),
  super boolean not null default false,
  ativo boolean not null default true,
  permissoes jsonb not null default '{}',
  criado_em timestamptz not null default now()
);

-- ---------- 2) QUEM PODE O QUÊ (S2) ----------
-- eu_pode('pedidos' | 'cardapio' | 'balcao' | 'relatorio' | 'pagamento'): o login atual tem essa permissão?
create or replace function eu_pode(chave text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from usuarios_painel u
                 where u.user_id = auth.uid() and u.ativo
                   and (u.super or u.permissoes->>chave = 'true'))
$$;
create or replace function eu_super() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from usuarios_painel u where u.user_id = auth.uid() and u.ativo and u.super)
$$;
revoke all on function eu_pode(text) from public;
revoke all on function eu_super() from public;
grant execute on function eu_pode(text) to anon, authenticated;
grant execute on function eu_super() to anon, authenticated;

alter table sistema           enable row level security;
alter table cardapio          enable row level security;
alter table pedidos           enable row level security;
alter table despesas          enable row level security;
alter table config_privada    enable row level security;
alter table pagamento_config  enable row level security;
alter table pagamento_segredo enable row level security;
alter table usuarios_painel   enable row level security;

-- apaga as regras antigas e abertas ("using (true)"), se este banco veio do sistema antigo
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('sistema','cardapio','pedidos','despesas','config_privada','pagamento_config','pagamento_segredo','usuarios_painel')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

create policy "cardapio: todos leem" on cardapio for select to anon, authenticated using (true);
create policy "cardapio: equipe do cardapio cria" on cardapio for insert to authenticated with check (eu_pode('cardapio'));
create policy "cardapio: equipe do cardapio altera" on cardapio for update to authenticated using (eu_pode('cardapio')) with check (eu_pode('cardapio'));

create policy "pedidos: equipe le" on pedidos for select to authenticated using (eu_pode('pedidos') or eu_pode('relatorio'));
create policy "pedidos: equipe altera" on pedidos for update to authenticated using (eu_pode('pedidos') or eu_pode('relatorio')) with check (eu_pode('pedidos') or eu_pode('relatorio'));
create policy "pedidos: balcao lanca venda" on pedidos for insert to authenticated with check (eu_pode('balcao') and origem = 'balcao');
create policy "pedidos: relatorio apaga" on pedidos for delete to authenticated using (eu_pode('relatorio'));

create policy "despesas: relatorio" on despesas for all to authenticated using (eu_pode('relatorio')) with check (eu_pode('relatorio'));
create policy "custos: relatorio" on config_privada for all to authenticated using (eu_pode('relatorio')) with check (eu_pode('relatorio'));

create policy "pagamento: le" on pagamento_config for select to authenticated using (eu_pode('pagamento'));
create policy "pagamento: altera" on pagamento_config for update to authenticated using (eu_pode('pagamento')) with check (eu_pode('pagamento'));
-- pagamento_segredo e sistema: sem regra nenhuma (ninguém do navegador lê nem grava)

create policy "usuarios: ve a si mesmo ou o dono ve todos" on usuarios_painel for select to authenticated using (user_id = auth.uid() or eu_super());
create policy "usuarios: so o dono altera" on usuarios_painel for update to authenticated using (eu_super()) with check (eu_super());
-- criar e apagar login: só pela função "pagamento" (servidor), que confere se é o dono

-- ---------- 3) TRAVAS NAS ALTERAÇÕES FEITAS PELO PAINEL ----------
-- Pedido: a equipe muda só status, pago, impresso e a taxa de cancelamento. Valor e itens não mudam.
create or replace function trava_pedido() returns trigger
language plpgsql set search_path = public as $$
declare c jsonb; tx jsonb; teto numeric;
begin
  if current_user <> 'authenticated' then return new; end if;   -- servidor e funções do banco passam direto
  if tg_op = 'INSERT' then
    -- venda de balcão: o total é recalculado com os preços do cardápio
    select dados into c from cardapio where id = 1;
    new.origem := 'balcao'; new.status := 'entregue'; new.itens := '{}'; new.carnes := '{}';
    new.pg_status := null; new.pg_id := null; new.pg_token := gen_random_uuid(); new.impresso := true;
    new.nome := left(coalesce(nullif(trim(new.nome), ''), 'Balcão'), 80);
    new.pagamento := left(coalesce(new.pagamento, ''), 40); new.entrega := 'Balcão';
    new.qtd_p := least(greatest(coalesce(new.qtd_p, 0), 0), 200); new.qtd_g := least(greatest(coalesce(new.qtd_g, 0), 0), 200);
    new.qtd_adic := least(greatest(coalesce(new.qtd_adic, 0), 0), 200); new.qtd_suco := least(greatest(coalesce(new.qtd_suco, 0), 0), 200);
    new.qtd_refri := least(greatest(coalesce(new.qtd_refri, 0), 0), 200);
    new.total := new.qtd_p * coalesce((c->>'P')::numeric, 0) + new.qtd_g * coalesce((c->>'G')::numeric, 0)
               + new.qtd_adic * coalesce((c->>'ad')::numeric, 0) + new.qtd_suco * coalesce((c->>'suco')::numeric, 0)
               + new.qtd_refri * coalesce((c->>'ref')::numeric, 0);
    if new.total <= 0 then raise exception 'Venda sem itens'; end if;
    new.criado_em := now();
    return new;
  end if;
  -- UPDATE: tudo volta ao que era, menos os campos liberados
  new.numero := old.numero; new.criado_em := old.criado_em; new.data := old.data; new.nome := old.nome;
  new.qtd_p := old.qtd_p; new.qtd_g := old.qtd_g; new.qtd_adic := old.qtd_adic; new.qtd_suco := old.qtd_suco; new.qtd_refri := old.qtd_refri;
  new.carnes := old.carnes; new.total := old.total; new.pagamento := old.pagamento; new.entrega := old.entrega; new.origem := old.origem;
  new.pg_status := old.pg_status; new.pg_id := old.pg_id; new.pg_token := old.pg_token;
  tx := new.itens->'taxa_cancel';
  new.itens := old.itens - 'taxa_cancel';
  if jsonb_typeof(tx) = 'object' then
    select coalesce((dados->>'taxaC')::numeric, 5) into teto from cardapio where id = 1;
    new.itens := new.itens || jsonb_build_object('taxa_cancel', jsonb_build_object(
      'valor', least(greatest(coalesce((tx->>'valor')::numeric, 0), 0), coalesce(teto, 5)),
      'em', left(coalesce(tx->>'em', ''), 40),
      'pago', coalesce(tx->>'pago', 'false') = 'true'));
  end if;
  return new;
end $$;
drop trigger if exists trava_pedido on pedidos;
create trigger trava_pedido before insert or update on pedidos for each row execute function trava_pedido();

-- Pagamento: o painel não liga sem token e não mexe nos campos do token (eles mudam só pelas funções abaixo)
create or replace function trava_pagamento() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  new.tem_token := old.tem_token; new.token_fim := old.token_fim; new.token_teste := old.token_teste;
  if new.ativo and not old.tem_token then raise exception 'Salve o token do Mercado Pago antes de ligar'; end if;
  if new.ativo and not (new.aceita_pix or new.aceita_cartao) then raise exception 'Deixe Pix ou cartão ligado'; end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists trava_pagamento on pagamento_config;
create trigger trava_pagamento before update on pagamento_config for each row execute function trava_pagamento();

-- Usuários: ninguém vira dono pelo painel, e o dono não pode ser desligado
create or replace function trava_usuario() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  new.user_id := old.user_id; new.email := old.email; new.super := old.super; new.criado_em := old.criado_em;
  if old.super then new.ativo := true; end if;
  new.nome := left(coalesce(new.nome, ''), 60);
  new.permissoes := jsonb_build_object(
    'pedidos', new.permissoes->>'pedidos' = 'true', 'cardapio', new.permissoes->>'cardapio' = 'true',
    'balcao', new.permissoes->>'balcao' = 'true', 'relatorio', new.permissoes->>'relatorio' = 'true',
    'pagamento', new.permissoes->>'pagamento' = 'true');
  return new;
end $$;
drop trigger if exists trava_usuario on usuarios_painel;
create trigger trava_usuario before update on usuarios_painel for each row execute function trava_usuario();

-- ---------- 4) TOKEN DO MERCADO PAGO: o painel grava e apaga, mas nunca lê (S4) ----------
create or replace function salvar_token_mp(t text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not eu_pode('pagamento') then raise exception 'Sem permissão'; end if;
  t := regexp_replace(coalesce(t, ''), '\s', '', 'g');
  if t !~ '^(APP_USR|TEST)-[A-Za-z0-9_-]{20,}$' or char_length(t) > 300 then raise exception 'Esse não parece um Access Token'; end if;
  update pagamento_segredo set access_token = t where id = 1;
  update pagamento_config set tem_token = true, token_fim = right(t, 4), token_teste = t like 'TEST-%', atualizado_em = now() where id = 1;
end $$;
create or replace function apagar_token_mp() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not eu_pode('pagamento') then raise exception 'Sem permissão'; end if;
  update pagamento_segredo set access_token = '' where id = 1;
  update pagamento_config set tem_token = false, token_fim = '', token_teste = false, ativo = false, atualizado_em = now() where id = 1;
end $$;
revoke all on function salvar_token_mp(text) from public;
revoke all on function apagar_token_mp() from public;
grant execute on function salvar_token_mp(text) to authenticated;
grant execute on function apagar_token_mp() to authenticated;

-- o site do cliente só precisa saber o que está ligado
create or replace function pagamento_publico() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ativo', ativo and tem_token and (aceita_pix or aceita_cartao),
    'pix', aceita_pix, 'cartao', aceita_cartao, 'entrega', aceita_entrega)
  from pagamento_config where id = 1
$$;
revoke all on function pagamento_publico() from public;
grant execute on function pagamento_publico() to anon, authenticated;

-- ---------- 5) CRIAR PEDIDO (S3): o banco confere cada item e calcula o preço ----------
-- O site manda só o que o cliente escolheu (itens.marmitas, itens.bebidas, itens.cliente).
-- Quantidades, preços e total que vierem do navegador são ignorados.
create or replace function criar_pedido(p jsonb)
returns table (numero bigint, total numeric, token uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  c jsonb; d jsonb; fz text; agora timestamp; hoje date; dia int; limite text;
  m jsonb; b jsonb; marms jsonb := '[]'; bebs jsonb := '[]';
  v_total numeric := 0; v_preco numeric; q int; x text;
  n_p int := 0; n_g int := 0; n_a int := 0; n_s int := 0; n_r int := 0;
  todas text[] := '{}'; carnes_m text[]; adic_m text[]; tira_m text[]; com_m text[]; acomp_ok text[];
  v_nome text; tel text; sec text; online boolean; cfg pagamento_config; v_num bigint; v_tok uuid;
begin
  select dados into c from cardapio where id = 1;
  if c is null then raise exception 'Cardápio não configurado'; end if;
  v_nome := regexp_replace(trim(coalesce(p->>'nome', '')), '\s+', ' ', 'g');
  if char_length(v_nome) < 3 or char_length(v_nome) > 80 then raise exception 'Nome inválido'; end if;

  -- dia e horário no fuso do restaurante
  fz := coalesce(nullif(trim(c->>'fuso'), ''), 'America/Sao_Paulo');
  if not exists (select 1 from pg_timezone_names where name = fz) then fz := 'America/Sao_Paulo'; end if;
  agora := now() at time zone fz; hoje := agora::date; dia := extract(dow from agora)::int;
  limite := coalesce(c->>'ate', '');
  if limite !~ '^\d{2}:\d{2}$' then limite := '10:00'; end if;
  if to_char(agora, 'HH24:MI') >= limite then raise exception 'Pedidos encerrados por hoje'; end if;
  d := c->'sem'->(dia::text);
  if d is null then raise exception 'Sem cardápio hoje'; end if;

  -- quem pediu
  tel := regexp_replace(coalesce(p->'itens'->'cliente'->>'telefone', ''), '\D', '', 'g');
  if char_length(tel) not between 10 and 11 then raise exception 'Telefone inválido'; end if;
  tel := '(' || left(tel, 2) || ') ' || substr(tel, 3, char_length(tel) - 6) || '-' || right(tel, 4);
  sec := left(regexp_replace(trim(coalesce(p->'itens'->'cliente'->>'secretaria', '')), '\s+', ' ', 'g'), 40);
  if (select count(*) from pedidos where data = hoje and origem = 'site' and itens->'cliente'->>'telefone' = tel) >= 10 then
    raise exception 'Limite de pedidos por telefone hoje';
  end if;

  -- marmitas
  if jsonb_typeof(p->'itens'->'marmitas') is distinct from 'array'
     or jsonb_array_length(p->'itens'->'marmitas') not between 1 and 15 then
    raise exception 'Quantidade de marmitas inválida';
  end if;
  for m in select value from jsonb_array_elements(p->'itens'->'marmitas') loop
    if jsonb_typeof(m) is distinct from 'object' then raise exception 'Marmita inválida'; end if;
    if coalesce(m->>'tam', '') not in ('P', 'G') then raise exception 'Tamanho inválido'; end if;
    if coalesce(m->>'tipo', '') not in ('Normal', 'FIT') then raise exception 'Tipo inválido'; end if;
    carnes_m := array(select value from jsonb_array_elements_text(case when jsonb_typeof(m->'carnes') = 'array' then m->'carnes' else '[]' end));
    adic_m   := array(select value from jsonb_array_elements_text(case when jsonb_typeof(m->'adic') = 'array' then m->'adic' else '[]' end));
    tira_m   := array(select value from jsonb_array_elements_text(case when jsonb_typeof(m->'tira') = 'array' then m->'tira' else '[]' end));
    if cardinality(carnes_m) > 2 or cardinality(carnes_m) <> (select count(distinct y) from unnest(carnes_m) y) then raise exception 'Escolha até 2 pratos diferentes'; end if;
    foreach x in array carnes_m loop
      if not exists (select 1 from jsonb_array_elements(coalesce(d->'carnes', '[]')) e where e->>'n' = x and e->>'on' in ('1', 'true')) then
        raise exception 'Prato indisponível: %', left(x, 60);
      end if;
    end loop;
    if cardinality(adic_m) <> (select count(distinct y) from unnest(adic_m) y) then raise exception 'Adicional repetido'; end if;
    foreach x in array adic_m loop
      if not coalesce(c->'adics', '[]') ? x then raise exception 'Adicional inválido: %', left(x, 60); end if;
    end loop;
    acomp_ok := array(select e->>'n' from jsonb_array_elements(coalesce(d->'acomp', '[]')) e
                      where coalesce(e->>'s', '') = '' or e->>'s' = m->>'tipo');
    tira_m := array(select y from unnest(tira_m) y where y = any(acomp_ok));
    com_m  := array(select y from unnest(acomp_ok) y where not (y = any(tira_m)));
    if cardinality(acomp_ok) > 0 and cardinality(com_m) = 0 then raise exception 'Escolha pelo menos 1 acompanhamento'; end if;
    if cardinality(acomp_ok) = 0 and cardinality(carnes_m) = 0 then raise exception 'Escolha pelo menos 1 prato'; end if;
    v_preco := (case when m->>'tam' = 'P' then (c->>'P')::numeric else (c->>'G')::numeric end)
             + (greatest(0, cardinality(carnes_m) - 1) + cardinality(adic_m)) * (c->>'ad')::numeric;
    v_total := v_total + v_preco;
    if m->>'tam' = 'P' then n_p := n_p + 1; else n_g := n_g + 1; end if;
    n_a := n_a + greatest(0, cardinality(carnes_m) - 1) + cardinality(adic_m);
    todas := todas || carnes_m;
    marms := marms || jsonb_build_array(jsonb_build_object(
      'nome', left(regexp_replace(trim(coalesce(m->>'nome', '')), '\s+', ' ', 'g'), 40),
      'tam', m->>'tam', 'tipo', m->>'tipo', 'carnes', to_jsonb(carnes_m), 'adic', to_jsonb(adic_m),
      'tira', to_jsonb(tira_m), 'com', to_jsonb(com_m), 'obs', left(coalesce(m->>'obs', ''), 120), 'preco', v_preco));
  end loop;

  -- bebidas: o preço vem do cardápio
  if jsonb_typeof(p->'itens'->'bebidas') = 'array' then
    if jsonb_array_length(p->'itens'->'bebidas') > 20 then raise exception 'Bebidas demais'; end if;
    for b in select value from jsonb_array_elements(p->'itens'->'bebidas') loop
      x := coalesce(b->>'n', '');
      if coalesce(b->>'q', '') !~ '^\d{1,2}$' then raise exception 'Quantidade de bebida inválida'; end if;
      q := (b->>'q')::int;
      if q < 1 or q > 20 then raise exception 'Quantidade de bebida inválida'; end if;
      if exists (select 1 from jsonb_array_elements(coalesce(c->'sucos', '[]')) e where 'Suco de ' || (e->>'n') = x and e->>'on' in ('1', 'true')) then
        v_preco := (c->>'suco')::numeric; n_s := n_s + q;
      elsif exists (select 1 from jsonb_array_elements(coalesce(c->'refs', '[]')) e where e->>'n' = x and e->>'on' in ('1', 'true')) then
        v_preco := (c->>'ref')::numeric; n_r := n_r + q;
      else
        raise exception 'Bebida indisponível: %', left(x, 60);
      end if;
      v_total := v_total + q * v_preco;
      bebs := bebs || jsonb_build_array(jsonb_build_object('n', x, 'q', q, 'p', v_preco));
    end loop;
  end if;

  -- forma de pagamento
  select * into cfg from pagamento_config where id = 1;
  online := coalesce(p->>'online', 'false') = 'true';
  if online and not (cfg.ativo and cfg.tem_token and (cfg.aceita_pix or cfg.aceita_cartao)) then
    raise exception 'Pagamento online desligado';
  end if;
  if not online and cfg.ativo and cfg.tem_token and not cfg.aceita_entrega then
    raise exception 'Este restaurante só aceita pagamento pelo site';
  end if;

  insert into pedidos (data, nome, itens, qtd_p, qtd_g, qtd_adic, qtd_suco, qtd_refri, carnes, total,
                       pagamento, entrega, origem, pg_status)
  values (hoje, v_nome,
          jsonb_build_object('marmitas', marms, 'bebidas', bebs, 'cliente', jsonb_build_object('secretaria', sec, 'telefone', tel)),
          n_p, n_g, n_a, n_s, n_r, todas, v_total,
          case when online then 'online' else 'Pagar na retirada' end, 'Retirar no local', 'site',
          case when online then 'pendente' end)
  returning pedidos.numero, pedidos.pg_token into v_num, v_tok;
  return query select v_num, v_total, case when online then v_tok end;
end $$;
revoke all on function criar_pedido(jsonb) from public;
grant execute on function criar_pedido(jsonb) to anon, authenticated;

-- ---------- 6) DONO: o login com o e-mail do dono vira dono sozinho ----------
create or replace function novo_login() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = (select nullif(dono_email, '') from sistema where id = 1) then
    insert into usuarios_painel (user_id, email, nome, super, ativo)
    values (new.id, lower(new.email), 'Dono', true, true)
    on conflict (user_id) do update set super = true, ativo = true;
  end if;
  return new;
end $$;
drop trigger if exists novo_login on auth.users;
create trigger novo_login after insert on auth.users for each row execute function novo_login();

-- ---------- 7) FOTOS (Storage): todos veem; só quem edita o cardápio envia ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "fotos: cardapio envia" on storage.objects;
drop policy if exists "fotos: cardapio troca" on storage.objects;
drop policy if exists "fotos: cardapio apaga" on storage.objects;
create policy "fotos: cardapio envia" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and eu_pode('cardapio'));
create policy "fotos: cardapio troca" on storage.objects for update to authenticated using (bucket_id = 'fotos' and eu_pode('cardapio'));
create policy "fotos: cardapio apaga" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and eu_pode('cardapio'));

-- ---------- 8) PEDIDOS AO VIVO NO PAINEL (Realtime; respeita as regras acima) ----------
do $$ begin
  alter publication supabase_realtime add table pedidos;
exception when duplicate_object then null; end $$;

-- ---------- 9) PERMISSÕES BÁSICAS DAS TABELAS ----------
revoke all on sistema, pagamento_segredo from anon, authenticated;
revoke insert, update, delete on cardapio, pedidos, despesas, config_privada, pagamento_config, usuarios_painel from anon;

-- ---------- 10) DONO: troque o e-mail e rode SÓ este bloco (pode rodar de novo) ----------
-- update sistema set dono_email = lower('email-do-dono@exemplo.com') where id = 1;
-- insert into usuarios_painel (user_id, email, nome, super, ativo)
--   select id, lower(email), 'Dono', true, true from auth.users where lower(email) = (select dono_email from sistema where id = 1)
--   on conflict (user_id) do update set super = true, ativo = true;
