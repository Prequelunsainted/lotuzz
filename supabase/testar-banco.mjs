// Como rodar (fora do projeto, numa pasta temporária):
//   npm i @electric-sql/pglite@0.3   e depois   node testar-banco.mjs <caminho do banco-lotuzz.sql>
// Esperado: "41 passaram, 0 falharam". Não vai para o site (pasta supabase não é publicada).
// Testa o banco-lotuzz.sql num Postgres de teste (PGlite), imitando o Supabase.
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";

const sqlPath = process.argv[2];
const db = new PGlite({ extensions: { pgcrypto } });
let ok = 0, falhou = 0;
const t = async (nome, fn) => {
  try { await fn(); ok++; console.log("OK    " + nome); }
  catch (e) { falhou++; console.log("FALHA " + nome + " -> " + e.message); }
};
const igual = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + " esperado " + JSON.stringify(b) + ", veio " + JSON.stringify(a)); };
const erra = async (sql, re, params) => {
  try { await db.query(sql, params); } catch (e) { if (re && !re.test(e.message)) throw new Error("erro diferente: " + e.message); return; }
  throw new Error("deveria ter dado erro");
};
const como = async (papel, uid) => {
  await db.exec("reset role");
  await db.exec(`select set_config('request.jwt.claim.sub', '${uid || ""}', false)`);
  if (papel) await db.exec("set role " + papel);
};

// ---- imitação do Supabase ----
await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
create schema auth; grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage; grant usage on schema storage to anon, authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to authenticated;
create publication supabase_realtime;
`);
await db.exec(fs.readFileSync(sqlPath, "utf8"));
console.log("Banco criado sem erro.");
await db.exec(fs.readFileSync(sqlPath, "utf8"));
console.log("Rodou de novo sem erro (pode rodar mais de uma vez).");

// ---- dados de teste ----
const tz = "America/Sao_Paulo";
const dow = (await db.query(`select extract(dow from now() at time zone '${tz}')::int d`)).rows[0].d;
const cardapio = {
  nome: "Teste", fuso: tz, ate: "23:59", P: 15, G: 20, ad: 5, suco: 5, ref: 6, taxaC: 5, adics: ["Carne", "Frango", "Ovo"],
  sucos: [{ n: "Laranja", on: 1 }, { n: "Uva", on: 0 }], refs: [{ n: "Coca zero", on: 1 }],
  sem: { [dow]: { carnes: [{ n: "Frango grelhado", on: 1 }, { n: "Bife acebolado", on: 1 }, { n: "Peixe", on: 0 }],
                  acomp: [{ n: "Arroz", s: "" }, { n: "Feijão", s: "" }, { n: "Abóbora", s: "FIT" }] } },
};
await db.query("insert into cardapio (id, dados) values (1, $1)", [cardapio]);
const U = { dono: "11111111-1111-1111-1111-111111111111", cozinha: "22222222-2222-2222-2222-222222222222",
            pag: "33333333-3333-3333-3333-333333333333", estranho: "44444444-4444-4444-4444-444444444444",
            balcao: "55555555-5555-5555-5555-555555555555" };
await db.exec("update sistema set dono_email = 'dono@teste.com'");
await db.query("insert into auth.users (id, email) values ($1, 'DONO@teste.com')", [U.dono]); // gatilho deve torná-lo dono
for (const [k, id] of Object.entries(U)) if (k !== "dono") await db.query("insert into auth.users (id, email) values ($1, $2)", [id, k + "@teste.com"]);
await db.query(`insert into usuarios_painel (user_id, email, permissoes) values
  ($1, 'cozinha@teste.com', '{"pedidos":true}'), ($2, 'pag@teste.com', '{"pagamento":true}'), ($3, 'balcao@teste.com', '{"balcao":true}')`, [U.cozinha, U.pag, U.balcao]);

const pedido = (mais = {}, marm = {}) => ({
  nome: "Ana Souza", total: 0.01, qtd_p: 0, // campos de preço vindos do navegador: devem ser ignorados
  itens: { cliente: { telefone: "(11) 98765-4321", secretaria: "RH" },
           marmitas: [{ tam: "G", tipo: "Normal", carnes: ["Frango grelhado", "Bife acebolado"], adic: ["Ovo"], tira: ["Feijão"], obs: "", preco: 0.01, ...marm }],
           bebidas: [{ n: "Suco de Laranja", q: 2, p: 0.01 }] },
  ...mais,
});
const criar = (p) => db.query("select * from criar_pedido($1)", [p]);

// ---- S3: preço ----
await t("S3 visitante cria pedido e o banco calcula o total (G 20 + 2ª carne 5 + ovo 5 + 2 sucos 10 = 40)", async () => {
  await como("anon"); const r = (await criar(pedido())).rows[0]; igual(Number(r.total), 40); igual(r.token, null, "token só para pagamento online:");
  await como(null); const p = (await db.query("select * from pedidos where numero = $1", [r.numero])).rows[0];
  igual([Number(p.total), p.qtd_g, p.qtd_adic, p.qtd_suco, p.pagamento], [40, 1, 2, 2, "Pagar na retirada"]);
  igual(p.itens.marmitas[0].com, ["Arroz"], "acompanhamentos que vão para a cozinha:");
});
await como("anon");
await t("S3 prato que não está no cardápio é recusado", () => erra("select * from criar_pedido($1)", /indisponível/, [pedido({}, { carnes: ["Picanha"] })]));
await t("S3 prato desligado (Peixe) é recusado", () => erra("select * from criar_pedido($1)", /indisponível/, [pedido({}, { carnes: ["Peixe"] })]));
await t("S3 três pratos na mesma marmita é recusado", () => erra("select * from criar_pedido($1)", /até 2/, [pedido({}, { carnes: ["Frango grelhado", "Bife acebolado", "Frango grelhado"] })]));
await t("S3 tamanho inventado é recusado", () => erra("select * from criar_pedido($1)", /Tamanho/, [pedido({}, { tam: "XG" })]));
await t("S3 adicional inventado é recusado", () => erra("select * from criar_pedido($1)", /Adicional/, [pedido({}, { adic: ["Lagosta"] })]));
await t("S3 bebida com quantidade negativa é recusada", () => erra("select * from criar_pedido($1)", /bebida/, [{ ...pedido(), itens: { ...pedido().itens, bebidas: [{ n: "Suco de Laranja", q: -3 }] } }]));
await t("S3 suco desligado (Uva) é recusado", () => erra("select * from criar_pedido($1)", /indisponível/, [{ ...pedido(), itens: { ...pedido().itens, bebidas: [{ n: "Suco de Uva", q: 1 }] } }]));
await t("S3 marmita sem nenhum acompanhamento é recusada", () => erra("select * from criar_pedido($1)", /acompanhamento/, [pedido({}, { tira: ["Arroz", "Feijão"] })]));
await t("S3 telefone inválido é recusado", () => erra("select * from criar_pedido($1)", /Telefone/, [{ ...pedido(), itens: { ...pedido().itens, cliente: { telefone: "123" } } }]));
await t("S3 pagamento online com pagamento desligado é recusado", () => erra("select * from criar_pedido($1)", /desligado/, [pedido({ online: true })]));
await t("S3 16 marmitas é recusado", () => erra("select * from criar_pedido($1)", /Quantidade/, [{ ...pedido(), itens: { ...pedido().itens, marmitas: Array(16).fill(pedido().itens.marmitas[0]) } }]));

// ---- S2: visitante e login sem permissão ----
await t("S2 visitante não lê pedidos", async () => { await como("anon"); igual((await db.query("select * from pedidos")).rows.length, 0); });
await t("S2 visitante não grava pedido direto na tabela", async () => { await como("anon"); await erra("insert into pedidos (nome, total) values ('x', 1)"); });
await t("S2 visitante não altera o cardápio", async () => { await como("anon"); await erra("update cardapio set dados = '{}'"); });
await t("S2 login sem cadastro no painel não lê pedidos", async () => { await como("authenticated", U.estranho); igual((await db.query("select * from pedidos")).rows.length, 0); });
await t("S2 login sem cadastro não altera o cardápio", async () => { await como("authenticated", U.estranho); igual((await db.query("update cardapio set dados = '{}' returning id")).rows.length, 0); });
await t("S2 login sem cadastro não se cadastra como dono", async () => { await como("authenticated", U.estranho); await erra("insert into usuarios_painel (user_id, email, super) values ($1, 'x', true)", null, [U.estranho]); });
await t("S2 cozinha lê pedidos", async () => { await como("authenticated", U.cozinha); igual((await db.query("select * from pedidos")).rows.length > 0, true); });
await t("S2 cozinha muda o status, mas o valor não muda", async () => {
  await como("authenticated", U.cozinha);
  const r = (await db.query("update pedidos set status = 'pronto', total = 0, nome = 'Hacker' returning status, total, nome")).rows[0];
  igual([r.status, Number(r.total), r.nome], ["pronto", 40, "Ana Souza"]);
});
await t("S2 cozinha registra taxa de cancelamento só até o teto (5)", async () => {
  await como("authenticated", U.cozinha);
  const r = (await db.query(`update pedidos set itens = itens || '{"taxa_cancel":{"valor":999,"em":"x","pago":false}}' returning itens->'taxa_cancel' tx`)).rows[0];
  igual(Number(r.tx.valor), 5);
});
await t("S2 cozinha não lê despesas nem custos", async () => { await como("authenticated", U.cozinha); igual((await db.query("select * from despesas")).rows.length + (await db.query("select * from config_privada")).rows.length, 0); });
await t("S2 cozinha não altera o cardápio", async () => { await como("authenticated", U.cozinha); igual((await db.query("update cardapio set dados = '{}' returning id")).rows.length, 0); });
await t("S2 cozinha não se dá mais permissões", async () => { await como("authenticated", U.cozinha); igual((await db.query(`update usuarios_painel set super = true, permissoes = '{"relatorio":true}' returning 1`)).rows.length, 0); });
await t("S2 cozinha não vê os outros usuários", async () => { await como("authenticated", U.cozinha); igual((await db.query("select user_id from usuarios_painel")).rows.length, 1); });
await t("S2 cozinha não lança venda de balcão", async () => { await como("authenticated", U.cozinha); await erra("insert into pedidos (nome, qtd_p) values ('x', 1)"); });
await t("S2 balcão lança venda e o banco recalcula o total (2 P = 30)", async () => {
  await como("authenticated", U.balcao); await db.query("insert into pedidos (nome, qtd_p, total, origem) values ('Balcão', 2, 0.01, 'balcao')");
  await como(null); igual(Number((await db.query("select total from pedidos where origem = 'balcao'")).rows[0].total), 30);
});
await t("S2 o e-mail do dono vira dono sozinho", async () => { await como(null); igual((await db.query("select super, email from usuarios_painel where user_id = $1", [U.dono])).rows[0], { super: true, email: "dono@teste.com" }); });
await t("S2 dono vê todos e muda permissões, mas não cria outro dono", async () => {
  await como("authenticated", U.dono); igual((await db.query("select * from usuarios_painel")).rows.length, 4);
  const r = (await db.query(`update usuarios_painel set super = true, permissoes = '{"cardapio":true,"lixo":true}' where user_id = $1 returning super, permissoes`, [U.cozinha])).rows[0];
  igual(r.super, false); igual(r.permissoes.cardapio, true); igual(r.permissoes.lixo, undefined);
});
await t("S2 dono não pode ser desativado", async () => { await como("authenticated", U.dono); igual((await db.query("update usuarios_painel set ativo = false where user_id = $1 returning ativo", [U.dono])).rows[0].ativo, true); });
await t("S2 usuário desativado perde o acesso na hora", async () => {
  await como(null); await db.query("update usuarios_painel set ativo = false where user_id = $1", [U.cozinha]);
  await como("authenticated", U.cozinha); igual((await db.query("select * from pedidos")).rows.length, 0);
});

// ---- S4: token ----
const TOK = "TEST-1234567890123456-121326-abcdefabcdefabcdefabcdefabcdef12-987654321";
await t("S4 ninguém do navegador lê a tabela do token", async () => {
  await como("authenticated", U.dono); await erra("select * from pagamento_segredo", /permission/);
  await como("anon"); await erra("select * from pagamento_segredo", /permission/);
});
await t("S4 cozinha não salva token", async () => { await como(null); await db.query("update usuarios_painel set ativo = true where user_id = $1", [U.cozinha]); await como("authenticated", U.cozinha); await erra("select salvar_token_mp($1)", /permissão/, [TOK]); });
await t("S4 não liga o pagamento sem token", async () => { await como("authenticated", U.pag); await erra("update pagamento_config set ativo = true", /token/); });
await t("S4 quem cuida do pagamento salva o token e vê só o final dele", async () => {
  await como("authenticated", U.pag); await db.query("select salvar_token_mp($1)", [TOK]);
  const c = (await db.query("select * from pagamento_config")).rows[0];
  igual([c.tem_token, c.token_fim, c.token_teste, "access_token" in c], [true, "4321", true, false]);
});
await t("S4 a tabela de configuração não aceita gravar token falso nos campos de aviso", async () => {
  await como("authenticated", U.pag); const r = (await db.query("update pagamento_config set tem_token = false, token_fim = 'zzzz' returning tem_token, token_fim")).rows[0];
  igual([r.tem_token, r.token_fim], [true, "4321"]);
});
await t("S4 o servidor (função pagamento) lê o token", async () => { await como("service_role"); igual((await db.query("select access_token from pagamento_segredo")).rows[0].access_token, TOK); });
await t("S4 texto que não é token é recusado", async () => { await como("authenticated", U.pag); await erra("select salvar_token_mp('oi')", /Access Token/); });
await t("Pagamento online: liga e o pedido online recebe a senha do pedido", async () => {
  await como("authenticated", U.pag); await db.query("update pagamento_config set ativo = true");
  await como("anon"); igual((await db.query("select pagamento_publico() p")).rows[0].p.ativo, true);
  const r = (await criar(pedido({ online: true }))).rows[0]; igual(typeof r.token, "string");
});
await t("S4 apagar o token desliga o pagamento online", async () => {
  await como("authenticated", U.pag); await db.query("select apagar_token_mp()");
  const c = (await db.query("select ativo, tem_token from pagamento_config")).rows[0]; igual([c.ativo, c.tem_token], [false, false]);
});
await t("Pedidos encerram no horário do cardápio", async () => {
  await como(null); await db.query(`update cardapio set dados = jsonb_set(dados, '{ate}', '"00:00"')`);
  await como("anon"); await erra("select * from criar_pedido($1)", /encerrados/, [pedido()]);
});

console.log(`\n${ok} passaram, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
