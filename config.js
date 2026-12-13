/* =====================================================================
   CONFIGURAÇÃO DO BANCO DE DADOS (Supabase) · Lotuzz
   Cole aqui os dados do projeto: Supabase > Project Settings > API Keys
   - SUPABASE_URL: a "Project URL" (ex.: https://abcdxyz.supabase.co)
   - SUPABASE_ANON_KEY: a chave PUBLICÁVEL, que começa com "sb_publishable_"
     (a chave "anon" antiga também funciona, mas o Supabase vai desativá-la)
   NUNCA cole aqui a chave "service_role" nem a "sb_secret_": elas dão acesso total ao banco.
   Com os dois campos vazios, site e painel abrem em MODO PRÉVIA (dados de exemplo, nada é enviado).
   ===================================================================== */
const SUPABASE_URL = "";
const SUPABASE_ANON_KEY = "";
const CONFIG_OK = SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.length > 30 && !/service_role|sb_secret_/.test(SUPABASE_ANON_KEY);
const LIB_OK = !!window.supabase;
const db = (CONFIG_OK && LIB_OK) ? window.supabase.createClient(SUPABASE_URL.trim().replace(/\/$/, ""), SUPABASE_ANON_KEY.trim()) : null;
