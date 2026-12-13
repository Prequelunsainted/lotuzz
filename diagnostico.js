/* diagnóstico da instalação (separado do HTML por causa da CSP) */
const out=document.getElementById("out");
function linha(ok,t,dica){out.innerHTML+="<div class='row'><div>"+(ok?"<b class='okTx'>OK</b> · ":"<b class='ruimTx'>Falta</b> · ")+t+(dica&&!ok?"<div class='mut'>"+dica+"</div>":"")+"</div></div>"}
async function testar(){out.innerHTML="";
 linha(LIB_OK,"Biblioteca do Supabase carregou","Sem internet ou bloqueio do navegador. Recarregue a página.");
 linha(SUPABASE_URL.startsWith("https://")&&SUPABASE_URL.includes("supabase.co"),"Project URL preenchida no config.js","Cole a URL tipo https://xxxx.supabase.co entre as aspas.");
 linha(SUPABASE_ANON_KEY.length>30,"Chave anon preenchida no config.js","Cole a chave publicável (começa com sb_publishable_) entre as aspas.");
 if(!db)return;
 const c=await db.from("cardapio").select("atualizado_em").eq("id",1).maybeSingle();
 linha(!c.error,"Conexão com o banco e tabela cardapio",c.error?("Erro: "+c.error.message+" — confira a chave e se o banco.sql foi rodado."):"");
 if(!c.error)linha(!!c.data,"Cardápio já publicado pelo restaurante"+(c.data?" (atualizado "+new Date(c.data.atualizado_em).toLocaleString("pt-BR")+")":""),"Entre no painel.html e preencha o cardápio uma vez.");
 const p=await db.from("pedidos").select("numero").limit(1);
 linha(!p.error&&p.data.length==0,"Pedidos protegidos (visitante não consegue ler)","ATENÇÃO: os pedidos estão visíveis para visitantes. Rode o banco-lotuzz.sql de novo.");
 const f=await db.rpc("criar_pedido",{p:{nome:"x"}});
 const fOk=f.error&&/inválid|configurado/i.test(f.error.message);
 linha(fOk,"Função criar_pedido instalada",f.error?("Resposta: "+f.error.message):"Resposta inesperada");
 /* pasta pública "fotos": pedir um arquivo que não existe diz se a pasta existe ("Object not found") ou não ("Bucket not found") */
 try{const r=await fetch(SUPABASE_URL.trim().replace(/\/$/,"")+"/storage/v1/object/public/fotos/teste.jpg"),j=await r.json().catch(()=>({}));
  linha(!/bucket/i.test((j.error||"")+" "+(j.message||"")),"Pasta de fotos das carnes criada (Storage)","Rode o arquivo banco-lotuzz.sql no SQL Editor do Supabase.")}
 catch(e){linha(false,"Pasta de fotos das carnes criada (Storage)","Não consegui consultar o Storage. Verifique a internet e teste de novo.")}
 const pg=await db.rpc("pagamento_publico");
 linha(!pg.error,"Banco pronto para pagamento online","Rode o arquivo banco-lotuzz.sql no SQL Editor do Supabase.");
 const fn=await db.functions.invoke("pagamento",{body:{acao:"verificar",numero:0,token:"x"}});
 let st=fn.error&&fn.error.context&&fn.error.context.status;
 linha(!fn.error||st==400,"Função de pagamento instalada (Edge Function \"pagamento\")",st==401?"A função existe, mas falta desligar \"Verify JWT\" nela (GUIA, PARTE 6).":"Só precisa se for usar pagamento online. Veja a PARTE 6 do GUIA.txt.");
 if(!pg.error)linha(true,"Pagamento online "+(pg.data&&pg.data.ativo?"LIGADO no painel":"desligado no painel (liga na aba Pagamento)"));
}
testar();
document.getElementById("bTestar").onclick=testar;
