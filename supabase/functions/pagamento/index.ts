// =====================================================================
// FUNÇÃO "pagamento" — Lotuzz  (Supabase > Edge Functions)
// "Verify JWT" fica DESLIGADO: o Mercado Pago avisa o pagamento chamando
// esta função sem login. A função confere tudo por conta própria.
//
// O token do Mercado Pago o restaurante cola no PAINEL (aba Pagamento). O painel só GRAVA
// (função salvar_token_mp); quem lê é só esta função, da tabela pagamento_segredo (S4).
//
//   acao "criar"     -> site do cliente pede o link de pagamento de um pedido
//   acao "verificar" -> site do cliente confere se o pedido já foi pago
//   acao "testar"    -> painel testa se o token do restaurante funciona
//   acao "usuario_criar" / "usuario_senha" / "usuario_excluir"
//                    -> só o DONO: cria login, troca senha, apaga login (aba Usuários)
//   (sem acao)       -> aviso automático do Mercado Pago (webhook)
// =====================================================================
import { createClient } from "jsr:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const MP = "https://api.mercadopago.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const resp = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function config() {
  const { data } = await sb.from("pagamento_config").select("*").eq("id", 1).maybeSingle();
  if (!data) return null;
  const { data: seg } = await sb.from("pagamento_segredo").select("access_token").eq("id", 1).maybeSingle();
  return { ...data, access_token: String(seg?.access_token || "") };
}
async function mp(token: string, path: string, init: RequestInit = {}) {
  const r = await fetch(MP + path, {
    ...init,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Mercado Pago " + r.status + ": " + (j.message || j.error || "erro"));
  return j;
}
const nP = (n: number) => String(n).padStart(4, "0");
// nome do restaurante (vem do cardápio configurado no painel); aparece no Mercado Pago e na fatura do cartão
async function nomeRestaurante() {
  const { data } = await sb.from("cardapio").select("dados").eq("id", 1).maybeSingle();
  return String(data?.dados?.nome || "").trim().slice(0, 60);
}
const fatura = (nome: string) =>
  nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().slice(0, 22).trim();
const refDe = (p: { numero: number; pg_token: string }) => p.numero + "-" + p.pg_token.slice(0, 8);
const NOME_PG: Record<string, string> = {
  bank_transfer: "Pix (online)", credit_card: "Cartão de crédito (online)",
  debit_card: "Cartão de débito (online)", prepaid_card: "Cartão (online)", account_money: "Saldo Mercado Pago (online)",
};

// Grava no pedido o resultado de um pagamento do Mercado Pago
async function aplicar(pay: any) {
  const ref = String(pay.external_reference || "");
  const numero = Number(ref.split("-")[0]);
  if (!numero) return null;
  const { data: p } = await sb.from("pedidos").select("numero,total,pg_token,pg_status,pago").eq("numero", numero).maybeSingle();
  if (!p || refDe(p) !== ref) return null; // não é deste pedido
  if (p.pg_status === "aprovado") return "aprovado"; // já confirmado, não volta atrás
  let st = "pendente";
  if (pay.status === "approved" && Number(pay.transaction_amount) >= Number(p.total) - 0.01) st = "aprovado";
  else if (["rejected", "cancelled", "refunded", "charged_back"].includes(pay.status)) st = "recusado";
  const campos: Record<string, unknown> = { pg_status: st, pg_id: String(pay.id || "") };
  if (st === "aprovado") { campos.pago = true; campos.pagamento = NOME_PG[pay.payment_type_id] || "Online"; }
  await sb.from("pedidos").update(campos).eq("numero", numero);
  return st;
}

// Quem está chamando (login do painel) e o que pode fazer
async function quem(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  const { data: u } = await sb.auth.getUser(jwt);
  if (!u?.user) return null;
  const { data: r } = await sb.from("usuarios_painel").select("*").eq("user_id", u.user.id).maybeSingle();
  return r && r.ativo ? r : null;
}
const pode = (r: any, chave: string) => !!r && (r.super || r.permissoes?.[chave] === true);
const PERMS = ["pedidos", "cardapio", "relatorio", "balcao", "pagamento"];
const limparPerms = (p: any) => Object.fromEntries(PERMS.map((k) => [k, p?.[k] === true]));

async function pedidoDoCliente(body: any) {
  const numero = Number(body.numero);
  if (!numero || !/^[0-9a-f-]{36}$/i.test(String(body.token || ""))) throw new Error("Pedido inválido");
  const { data: p } = await sb.from("pedidos").select("*").eq("numero", numero).eq("pg_token", body.token).maybeSingle();
  if (!p) throw new Error("Pedido não encontrado");
  return p;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  let body: any = {};
  try { body = await req.json(); } catch { /* aviso do MP pode vir sem corpo */ }

  try {
    // ---------- PAINEL: usuários (só o dono) ----------
    if (String(body.acao || "").startsWith("usuario_")) {
      const eu = await quem(req);
      if (!eu?.super) return resp({ erro: "Só o dono pode mexer em usuários" }, 403);
      const senhaOk = (s: string) => typeof s === "string" && s.length >= 8;
      if (body.acao === "usuario_criar") {
        const email = String(body.email || "").trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return resp({ erro: "E-mail inválido" }, 400);
        if (!senhaOk(body.senha)) return resp({ erro: "A senha precisa ter pelo menos 8 caracteres" }, 400);
        const { data, error } = await sb.auth.admin.createUser({ email, password: body.senha, email_confirm: true });
        if (error) return resp({ erro: /already|registered|exists/i.test(error.message) ? "Já existe um login com esse e-mail" : error.message }, 400);
        await sb.from("usuarios_painel").upsert({
          user_id: data.user.id, email, nome: String(body.nome || "").slice(0, 60),
          permissoes: limparPerms(body.permissoes), ativo: true, super: false,
        });
        return resp({ ok: true });
      }
      const { data: alvo } = await sb.from("usuarios_painel").select("*").eq("user_id", String(body.user_id || "")).maybeSingle();
      if (!alvo) return resp({ erro: "Usuário não encontrado" }, 404);
      if (body.acao === "usuario_senha") {
        if (!senhaOk(body.senha)) return resp({ erro: "A senha precisa ter pelo menos 8 caracteres" }, 400);
        const { error } = await sb.auth.admin.updateUserById(alvo.user_id, { password: body.senha });
        if (error) return resp({ erro: error.message }, 400);
        return resp({ ok: true });
      }
      if (body.acao === "usuario_excluir") {
        if (alvo.super) return resp({ erro: "O dono não pode ser excluído" }, 400);
        const { error } = await sb.auth.admin.deleteUser(alvo.user_id);
        if (error) return resp({ erro: error.message }, 400);
        return resp({ ok: true });
      }
      return resp({ erro: "Ação desconhecida" }, 400);
    }

    const cfg = await config();
    if (!cfg) return resp({ erro: "Falta rodar o banco-lotuzz.sql no Supabase" }, 500);

    // ---------- PAINEL: testar o token ----------
    if (body.acao === "testar") {
      const eu = await quem(req);
      if (!eu) return resp({ erro: "Entre no painel de novo" }, 401);
      if (!pode(eu, "pagamento")) return resp({ erro: "Seu usuário não tem acesso ao pagamento" }, 403);
      const token = String(cfg.access_token || "").trim();
      if (!token) return resp({ erro: "Nenhum token salvo" }, 400);
      const me = await mp(token, "/users/me");
      return resp({ ok: true, conta: me.nickname || me.email || String(me.id), email: me.email || "", teste: token.startsWith("TEST-") });
    }

    // ---------- SITE: criar o link de pagamento ----------
    if (body.acao === "criar") {
      if (!cfg.ativo || !cfg.access_token) return resp({ erro: "Pagamento online desligado" }, 400);
      const p = await pedidoDoCliente(body);
      if (p.pg_status === "aprovado") return resp({ status: "aprovado" });
      if (p.status === "cancelado") return resp({ erro: "Pedido cancelado" }, 400);
      const volta = String(body.volta || "");
      const base = /^https:\/\//.test(volta) ? volta.split("#")[0].split("?")[0] : "";
      const retorno = base ? base + "?pedido=" + p.numero + "&t=" + p.pg_token : undefined;
      const excl: { id: string }[] = [{ id: "ticket" }, { id: "atm" }]; // sem boleto/lotérica (demoram dias)
      if (!cfg.aceita_pix) excl.push({ id: "bank_transfer" });
      if (!cfg.aceita_cartao) excl.push({ id: "credit_card" }, { id: "debit_card" }, { id: "prepaid_card" });
      const agora = new Date(), fim = new Date(agora.getTime() + 60 * 60 * 1000); // link vale 1 hora
      const nome = await nomeRestaurante();
      const pref = await mp(cfg.access_token, "/checkout/preferences", {
        method: "POST",
        body: JSON.stringify({
          items: [{ id: String(p.numero), title: "Pedido Nº " + nP(p.numero) + (nome ? " - " + nome : ""), quantity: 1, unit_price: Number(p.total), currency_id: "BRL" }],
          payer: { name: p.nome },
          external_reference: refDe(p),
          notification_url: SB_URL + "/functions/v1/pagamento",
          ...(retorno ? { back_urls: { success: retorno, pending: retorno, failure: retorno }, auto_return: "approved" } : {}),
          payment_methods: { excluded_payment_types: excl, installments: 1 },
          ...(fatura(nome) ? { statement_descriptor: fatura(nome) } : {}),
          expires: true, expiration_date_from: agora.toISOString(), expiration_date_to: fim.toISOString(),
        }),
      });
      await sb.from("pedidos").update({ pg_status: "pendente" }).eq("numero", p.numero);
      return resp({ link: pref.init_point });
    }

    // ---------- SITE: o cliente voltou do Mercado Pago — já pagou? ----------
    if (body.acao === "verificar") {
      const p = await pedidoDoCliente(body);
      if (p.pg_status === "aprovado") return resp({ status: "aprovado", numero: p.numero, total: p.total });
      let st = p.pg_status || "pendente";
      if (cfg.access_token) {
        const r = await mp(cfg.access_token, "/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(refDe(p)));
        const lista: any[] = r.results || [];
        const pay = lista.find((x) => x.status === "approved") || lista[0];
        if (pay) st = (await aplicar(pay)) || st;
      }
      return resp({ status: st, numero: p.numero, total: p.total });
    }

    // ---------- AVISO AUTOMÁTICO DO MERCADO PAGO (webhook) ----------
    // Por segurança não confiamos no aviso: buscamos o pagamento direto no Mercado Pago.
    const tipo = body.type || body.topic || url.searchParams.get("type") || url.searchParams.get("topic");
    const id = body?.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id");
    if (tipo === "payment" && id && cfg.access_token) {
      const pay = await mp(cfg.access_token, "/v1/payments/" + encodeURIComponent(String(id)));
      await aplicar(pay);
    }
    return resp({ ok: true });
  } catch (e) {
    console.error(e);
    return resp({ erro: (e as Error).message || "Erro" }, 400);
  }
});
