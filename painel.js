/* ===================== PAINEL DO RESTAURANTE · LOTUZZ (com banco Supabase) ===================== */
let D=clone(BASE),diaAdm=HOJE>=1&&HOJE<=6?HOJE:1,PED=[],TXS=[],DESP=[],CU={P:8,G:11,A:2.5,S:2,R:3.5,T:2},filtro="abertos",canal=null;
const hojeISO=()=>{const h=hojePV();return h.y+"-"+String(h.m).padStart(2,"0")+"-"+String(h.d).padStart(2,"0")}; /* data no fuso do restaurante, igual à do banco */
const iso=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const br=s=>s.split("-").reverse().slice(0,2).join("/");
const hora=t=>horaFuso(t);  /* sempre no fuso do restaurante, não no do aparelho */
const nP=n=>String(n).padStart(4,"0");
function sw(on,fn){const b=document.createElement("button");b.className="sw"+(on?" on":"");b.onclick=fn;return b}
function lixo(fn,rot){const x=document.createElement("button");x.className="x";x.innerHTML=ico("lixo");x.setAttribute("aria-label",rot||"Apagar");x.onclick=fn;return x}
function erro(e,msg){console.error(e);toast(msg||"Erro ao falar com o banco. Verifique a internet.")}

/* ---------- LOGIN (Supabase Auth: e-mail + senha) ---------- */
async function iniciar(){
 await acertarRelogio();diaAdm=HOJE>=1&&HOJE<=6?HOJE:1;setInterval(acertarRelogio,600000);
 if(!db&&LIB_OK){abrirPrevia();return}
 if(!db){$("cfgS").classList.remove("hid");$("cfgMsg").innerHTML=!LIB_OK?"Não consegui carregar a biblioteca do banco. Verifique a internet e recarregue a página.":"Abra o arquivo <b>config.js</b> (botão direito > Abrir com > Bloco de Notas) e cole a Project URL e a chave anon do Supabase. Depois publique a pasta de novo no Netlify.";return}
 const {data:{session}}=await db.auth.getSession();
 session?abrirPainel(session):telaLogin()}
/* Login no padrão do dono: só "Continuar com e-mail" (Apple e Google não estão configurados neste projeto).
   No aparelho fica guardado só o NOME do método usado, nunca o e-mail. */
function telaLogin(){$("loginS").classList.remove("hid");$("ultEmail").classList.toggle("hid",mem.get(chave("login_metodo"))!="email");
 $("lForm").onsubmit=e=>{e.preventDefault();entrar()}}
function loginEmail(){$("lForm").classList.remove("hid");$("lBot").classList.add("hid");$("lMail").setAttribute("aria-expanded","true");$("lU").focus()}
async function entrar(){const u=$("lU").value.trim(),s=$("lS").value;$("lErr").textContent="";
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u)){$("lErr").textContent="Coloque um e-mail válido.";$("lU").focus();return}
 if(!s){$("lErr").textContent="Coloque a senha.";$("lS").focus();return}
 $("lBtn").disabled=true;$("lBtn").textContent="Entrando…";
 const {data,error}=await db.auth.signInWithPassword({email:u,password:s});
 $("lBtn").disabled=false;$("lBtn").textContent="Entrar";
 if(error){$("lErr").textContent=/fetch|network/i.test(error.message||"")?"Sem conexão com o servidor. Verifique a internet.":"E-mail ou senha incorretos.";$("lS").value="";$("lS").focus();return}
 mem.set(chave("login_metodo"),"email");$("loginS").classList.add("hid");abrirPainel(data.session)}
async function sair(){if(!db){location.reload();return}if(canal)db.removeChannel(canal);await db.auth.signOut();location.reload()}

/* ---------- NÍVEIS DE ACESSO ---------- */
const PERMS=[["pedidos","Pedidos","ver os pedidos do dia, mudar status, imprimir, marcar pago"],["cardapio","Cardápio","editar cardápio, preços, fotos, WhatsApp e Pix"],["balcao","Venda de balcão","lançar vendas feitas fora do site"],["relatorio","Relatório e financeiro","faturamento, lucro, custos, despesas, exportar e apagar pedidos"],["pagamento","Pagamento online","token do Mercado Pago e formas de pagamento"]];
let EU=null;
const pode=k=>!!EU&&(EU.super||!!(EU.permissoes||{})[k]);
const ABAS=[["m0","vPed",()=>pode("pedidos")],["m1","vCard",()=>pode("cardapio")],["m2","vRel",()=>pode("relatorio")||pode("balcao")],["m3","vPag",()=>pode("pagamento")],["m4","vUsr",()=>!!(EU&&EU.super)]];
async function carregarEu(uid){const {data,error}=await db.from("usuarios_painel").select("*").eq("user_id",uid).maybeSingle();
 if(error){/* sem conferir no banco, não abre nada (S2): quem decide o acesso é o banco */
  EU=null;console.warn(error);$("semAcTx").textContent="Não consegui conferir seu acesso agora. Verifique a internet e entre de novo.";return false}
 EU=data;return !!(data&&data.ativo&&(data.super||PERMS.some(p=>(data.permissoes||{})[p[0]])))}
async function abrirPainel(session){
 $("nav").classList.remove("hid");
 if(!await carregarEu(session.user.id)){$("semAc").classList.remove("hid");if(EU&&!EU.ativo)$("semAcTx").textContent="Seu acesso ao painel foi desativado. Fale com o administrador.";return}
 $("adm").classList.remove("hid");$("uMail").textContent=session.user.email+(EU.super?" · dono":"");
 $("uOla").textContent=(EU.nome||"").trim().split(" ")[0]||session.user.email.split("@")[0];$("uAv").textContent=((EU.nome||session.user.email).trim()[0]||"?").toUpperCase();
 ABAS.forEach(([b,,ok])=>$(b).classList.toggle("hid",!ok()));
 $("relBal").classList.toggle("hid",!pode("balcao"));document.querySelectorAll("#vRel .fin").forEach(e=>e.classList.toggle("hid",!pode("relatorio")));
 try{
  const {data,error}=await db.from("cardapio").select("dados").eq("id",1).maybeSingle();if(error)throw error;
  if(data&&data.dados&&data.dados.sem)D=data.dados;else if(pode("cardapio"))await db.from("cardapio").upsert({id:1,dados:D});nomeP();
  if(pode("relatorio")){const c=await db.from("config_privada").select("custos").eq("id",1).maybeSingle();if(c.data)CU={...CU,...c.data.custos}}
 }catch(e){erro(e)}
 const t=await db.from("pedidos").select("impresso").limit(1);TEM_IMP=!(t.error&&(t.error.code=="42703"||/impresso/i.test(t.error.message||"")));
 $("avisoAt").classList.toggle("hid",TEM_IMP);$("papel").value=papel;$("autoImp").classList.toggle("on",autoImp);
 render();if(pode("pedidos")){await carregarHoje();aoVivo()}
 modo(ABAS.findIndex(a=>a[2]()))}
function modo(n){if(!ABAS[n]||!ABAS[n][2]())return;ABAS.forEach(([b,v],i)=>{$(b).classList.toggle("on",i==n);$(v).classList.toggle("hid",i!=n)});if(n==3)carregarPag();if(n==4)carregarUsuarios();$("mobA").classList.toggle("hid",n!=1);if(n==2)rRel();if(n==0&&pode("pedidos"))rHoje();scrollTo(0,0)}

/* ---------- PEDIDOS AO VIVO ---------- */
let HJ=[];
async function carregarHoje(){const {data,error}=await db.from("pedidos").select("*").eq("data",hojeISO()).order("numero",{ascending:false});if(error)return erro(error);HJ=data;rHoje()}
function bip(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.value=.2;o.start();setTimeout(()=>{o.frequency.value=1175},180);setTimeout(()=>{o.stop();a.close()},400)}catch(e){}}
function aoVivo(){canal=db.channel("pedidos-lotuzz").on("postgres_changes",{event:"*",schema:"public",table:"pedidos"},p=>{
  if(p.eventType=="INSERT"&&p.new.data==hojeISO()){HJ.unshift(p.new);if(!espera(p.new)){bip();toast("Novo pedido Nº "+nP(p.new.numero)+" — "+p.new.nome);if(autoImp&&p.new.origem=="site")naFila(p.new)}}
  else if(p.eventType=="UPDATE"){const i=HJ.findIndex(x=>x.numero==p.new.numero);if(i>=0){const era=HJ[i];if(!TEM_IMP)p.new.impresso=era.impresso;HJ[i]=p.new;
   if(espera(era)&&p.new.pg_status=="aprovado"){bip();toast("Pedido Nº "+nP(p.new.numero)+" pago pelo site — "+p.new.nome);if(autoImp&&!p.new.impresso)naFila(p.new)}}}
  else if(p.eventType=="DELETE"){HJ=HJ.filter(x=>x.numero!=p.old.numero)}
  rHoje()}).subscribe(st=>{$("aoVivo").textContent=st=="SUBSCRIBED"?"Ao vivo":"Reconectando";$("aoVivo").className="vivo"+(st=="SUBSCRIBED"?"":" off");
  if(st=="SUBSCRIBED"&&jaConectou)carregarHoje();if(st=="SUBSCRIBED")jaConectou=true})}
let jaConectou=false;
async function mudar(p,campos){Object.assign(p,campos);rHoje();if(!db)return;const {error}=await db.from("pedidos").update(campos).eq("numero",p.numero);if(error){erro(error);carregarHoje()}}
/* dados de quem pediu (pedidos antigos e de balcão não têm) */
const cli=p=>(p.itens&&p.itens.cliente)||{};
const contato=p=>[cli(p).telefone&&esc(cli(p).telefone),cli(p).secretaria&&esc(cli(p).secretaria)].filter(Boolean).join(" · ");
function descPedido(p){const it=p.itens||{};let h="";(it.marmitas||[]).forEach((m,k)=>{h+="<div>"+(m.nome?"<b>"+esc(m.nome)+":</b> ":"")+(m.tam=="P"?"P":"G")+" "+esc(m.tipo)+" — <b>"+(esc((m.carnes||[]).join(" + "))||"sem carne")+"</b>"+(m.adic&&m.adic.length?" + "+esc(m.adic.join(", ")):"")+(m.tira&&m.tira.length?" <span class='mut'>(sem "+esc(m.tira.join(", "))+")</span>":"")+(m.obs?" <i>"+esc(m.obs)+"</i>":"")+"</div>"});
 (it.bebidas||[]).forEach(b=>h+="<div>"+esc(b.q)+"× "+esc(b.n)+"</div>");if(!h)h="<div>"+esc((+p.qtd_p||0)+(+p.qtd_g||0))+" marmita(s)</div>";return h}
/* pedido online que ainda não foi pago: não conta, não imprime, não vai para a cozinha */
const espera=p=>p.pg_status=="pendente"||p.pg_status=="recusado";
function rHoje(){
 const ab=HJ.filter(p=>p.status!="cancelado"&&!espera(p)),fat=ab.reduce((s,p)=>s+ +p.total,0)+HJ.reduce((s,p)=>s+(p.status=="cancelado"&&taxaDe(p)?taxaDe(p).valor:0),0);
 const k=(t,v,cls)=>"<div class='kpi "+(cls||"")+"'><div class='mut'>"+t+"</div><b>"+v+"</b></div>";
 const novos=HJ.filter(p=>p.status=="novo"&&!espera(p)).length;$("nNovos").textContent=novos||"";
 $("kHoje").innerHTML=k("Novos",novos,novos?"neg":"")+k("Prontos",HJ.filter(p=>p.status=="pronto").length)+k("Marmitas",ab.reduce((s,p)=>s+p.qtd_p+p.qtd_g,0))+k("Faturado hoje",R(fat),"pos");
 const fl=faltam().length;$("bFaltam").textContent="Imprimir os que faltam"+(fl?" ("+fl+")":"");$("bFaltam").disabled=!fl;$("resumo").innerHTML=resumoHTML();
 /* trilho de comandas: Novos, Prontos e Entregues (cancelados no fim da terceira coluna). Pedido online pendente nunca aparece. */
 const L=$("listaHoje"),vis=HJ.filter(p=>!espera(p));L.innerHTML="";
 [["Novos",p=>p.status=="novo","Nenhum pedido novo."],["Prontos",p=>p.status=="pronto","Nada pronto esperando."],["Entregues",p=>p.status=="entregue"||p.status=="cancelado","Nada entregue ainda."]].forEach(([t,f,v])=>{
  const ls=vis.filter(f).sort((x,y)=>(x.status=="cancelado")-(y.status=="cancelado")||y.numero-x.numero),C=document.createElement("section");C.className="col";C.setAttribute("aria-label",t);
  C.innerHTML="<h3><span>"+t+"</span><span>"+ls.length+"</span></h3><div class='barraT'></div>"+(ls.length?"":"<p class='vazio'>"+v+"</p>");
  ls.forEach(p=>C.append(cartaoPed(p)));L.append(C)})}
/* uma comanda pendurada: número, hora, valor, quem, itens, etiquetas e a ação principal */
function cartaoPed(p){const c=document.createElement("article");c.className="ped picoteB "+p.status;
 c.innerHTML="<div class='h'><b>"+nP(p.numero)+"</b><small>"+esc(hora(p.criado_em))+"</small><span class='v'>"+R(p.total)+"</span></div><div class='q'>"+esc(p.nome)+"</div>"+(contato(p)?"<div class='ctt'>"+contato(p)+"</div>":"")+
  "<div class='it'>"+descPedido(p)+"</div><div class='ctt' style='margin-top:4px'>"+esc(p.pagamento)+"</div>";
 const tg=document.createElement("div");tg.className="tags";const tx=taxaDe(p);
 if(p.status=="cancelado"){tg.insertAdjacentHTML("beforeend","<span class='pill'>Cancelado</span>");
  if(tx){const t=document.createElement("button");t.className="pill"+(tx.pago?" ok":"");t.title="Toque para marcar a taxa como paga ou a receber";t.textContent="Taxa "+R(tx.valor)+" · "+(tx.pago?"paga":"a receber");t.onclick=()=>mudar(p,{itens:{...(p.itens||{}),taxa_cancel:{...tx,pago:!tx.pago}}});tg.append(t)}}
 else{const pg=document.createElement("button");pg.className="pill"+(p.pago?" ok":"");pg.title="Toque para trocar entre pago e a receber";pg.textContent=p.pago?"Pago":"A receber";pg.onclick=()=>mudar(p,{pago:!p.pago});tg.append(pg)}
 if(p.pg_status=="aprovado")tg.insertAdjacentHTML("beforeend","<span class='pill ok'>Pago no site</span>");
 if(p.impresso)tg.insertAdjacentHTML("beforeend","<span class='pill ok'>Impresso</span>");
 c.append(tg);
 const a=document.createElement("div");a.className="ac";
 const bt=(t,cls,fn)=>{const b=document.createElement("button");b.className="btn "+cls;b.textContent=t;b.onclick=fn;a.append(b)};
 const mini=(ic,rot,fn)=>{const b=document.createElement("button");b.className="mini";b.innerHTML=ico(ic);b.title=rot;b.setAttribute("aria-label",rot);b.onclick=fn;a.append(b)};
 if(p.status=="novo")bt("Marcar pronto","",()=>mudar(p,{status:"pronto"}));
 if(p.status=="pronto")bt("Entregue","g",()=>mudar(p,{status:"entregue"}));
 if(p.status!="cancelado")mini("impr",p.impresso?"Reimprimir a comanda":"Imprimir a comanda",()=>imprimirPedidos([p]));
 if(p.status=="pronto")mini("zap","Avisar no WhatsApp",()=>{const t=(cli(p).telefone||"").replace(/\D/g,"");if(!t)return toast("Abra a conversa do cliente e avise que o Nº "+nP(p.numero)+" está pronto");
  window.open("https://wa.me/55"+t+"?text="+encodeURIComponent("Olá, "+p.nome.split(" ")[0]+"! Seu pedido Nº "+nP(p.numero)+" do "+nomeRest(D)+" está pronto para retirada."),"_blank","noopener")});
 if(a.children.length)c.append(a);
 const sb=document.createElement("div");sb.className="sub";const lk=(t,fn)=>{const b=document.createElement("button");b.textContent=t;b.onclick=fn;sb.append(b)};
 if(p.status=="entregue"||p.status=="pronto")lk(p.status=="pronto"?"Voltar para novos":"Reabrir",()=>mudar(p,{status:"novo"}));
 if(p.status=="cancelado")lk("Reabrir",()=>{if(tx&&!confirm("Reabrir o pedido Nº "+nP(p.numero)+"? A taxa de cancelamento de "+R(tx.valor)+" será retirada."))return;
  const it={...(p.itens||{})};delete it.taxa_cancel;mudar(p,{status:"novo",itens:it})});
 if(p.status!="cancelado")lk("Cancelar",()=>cancelar(p));
 c.append(sb);return c}
/* ---------- CANCELAMENTO: depois do horário (09:30) o cliente paga a taxa (R$ 5,00) ----------
   A taxa fica guardada no próprio pedido (itens.taxa_cancel = {valor, em, pago}) e entra no Relatório. */
const taxaDe=p=>{const t=p&&p.itens&&p.itens.taxa_cancel;return t&&+t.valor>0?{...t,valor:+t.valor}:null};
async function cancelar(p){
 if(p.data!=hojeISO()||!cancComTaxa(D)){if(confirm("Cancelar pedido Nº "+nP(p.numero)+"? Ele sai do faturamento.\n\n(Antes das "+hh(limiteCanc(D))+": sem taxa de cancelamento.)"))mudar(p,{status:"cancelado"});return}
 const r=await escolher("Cancelar pedido Nº "+nP(p.numero),"Já passou das <b>"+hh(limiteCanc(D))+"</b>. Pela regra, o cliente <b>"+esc(p.nome)+"</b> paga a taxa de cancelamento de <b>"+R(taxaCanc(D))+"</b>. Ela fica registrada como <b>a receber</b> e entra no Relatório.",
  [["taxa","Cancelar e registrar taxa de "+R(taxaCanc(D)),"btn w"],["sem","Cancelar sem cobrar taxa","btn o w"],["","Voltar","btn o w"]]);
 if(r=="taxa")mudar(p,{status:"cancelado",itens:{...(p.itens||{}),taxa_cancel:{valor:taxaCanc(D),em:agoraReal().toISOString(),pago:false}}}).then(()=>toast("Pedido cancelado · taxa de "+R(taxaCanc(D))+" registrada"));
 else if(r=="sem")mudar(p,{status:"cancelado"})}
/* janelinha com botões (usa o estilo da confirmação do site do cliente) */
function escolher(titulo,html,botoes){return new Promise(ok=>{const F=document.createElement("div");F.className="fx";F.setAttribute("role","dialog");F.setAttribute("aria-modal","true");
 const C=document.createElement("div");C.className="fxC dlg";C.innerHTML="<h2>"+esc(titulo)+"</h2><p>"+html+"</p><div class='pgA'></div>";
 const fim=v=>{F.remove();document.removeEventListener("keydown",esc_);ok(v)},esc_=e=>{if(e.key=="Escape")fim("")};
 botoes.forEach(([v,t,cls])=>{const b=document.createElement("button");b.className=cls;b.textContent=t;b.onclick=()=>fim(v);C.lastChild.append(b)});
 F.onclick=e=>{if(e.target==F)fim("")};document.addEventListener("keydown",esc_);F.append(C);document.body.append(F);C.querySelector("button").focus()})}

/* ---------- IMPRESSÃO (comanda de cada pedido + resumo da cozinha) ---------- */
/* Papel e "imprimir sozinho" ficam guardados no aparelho, porque a impressora é de cada aparelho. */
const mem={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let papel=mem.get(chave("papel"))||"80",autoImp=mem.get(chave("auto"))=="1",TEM_IMP=true,filaImp=[],tImp=null;
function trocarPapel(){papel=$("papel").value;mem.set(chave("papel"),papel)}
function trocarAuto(){autoImp=!autoImp;mem.set(chave("auto"),autoImp?"1":"0");$("autoImp").classList.toggle("on",autoImp);if(autoImp)toast("Deixe o painel aberto: cada pedido novo já abre a impressão")}
const entregaCurta=e=>(e||"").replace(/^Entregar no meu setor\/sala:\s*/,"ENTREGAR: ").replace(/^Retirar no local$/,"RETIRA NO LOCAL");
function comanda(p){const it=p.itens||{},ms=it.marmitas||[],bs=it.bebidas||[];
 let h="<div class='cmd'><div class='cT'>"+esc(nomeRest(D).toUpperCase())+"</div><div class='cN'><span>Nº "+nP(p.numero)+"</span><small>"+br(p.data)+" "+hora(p.criado_em)+"</small></div>"+
  "<div class='cC'>"+esc(p.nome)+"</div>"+(cli(p).secretaria?"<div class='cE'>"+esc(cli(p).secretaria)+"</div>":"")+(cli(p).telefone?"<div class='cE'>Tel: "+esc(cli(p).telefone)+"</div>":"")+"<div class='cE'>"+esc(entregaCurta(p.entrega))+"</div><hr>";
 ms.forEach((m,k)=>{h+="<div class='cM'>"+(m.nome?"<div class='cMn'>"+esc(m.nome).toUpperCase()+"</div>":"")+"<div class='cMt'>"+(k+1)+") "+(m.tam=="P"?"PEQUENA":"GRANDE")+" "+esc(m.tipo).toUpperCase()+"</div><div class='cCa'>"+esc((m.carnes||[]).join(" + ")||"SEM CARNE")+"</div>"+
   (m.com&&m.com.length?"<div class='cP'>Com: "+esc(m.com.join(", "))+"</div>":"")+
   (m.tira&&m.tira.length?"<div class='cS'>SEM: "+esc(m.tira.join(", "))+"</div>":"")+
   (m.adic&&m.adic.length?"<div class='cS'>+ ADICIONAL: "+esc(m.adic.join(", "))+"</div>":"")+
   (m.obs?"<div class='cO'>Obs: "+esc(m.obs)+"</div>":"")+"</div>"});
 if(!ms.length)h+="<div class='cM'>"+[[p.qtd_p,"marmita(s) P"],[p.qtd_g,"marmita(s) G"],[p.qtd_adic,"adicional(is)"],[p.qtd_suco,"suco(s)"],[p.qtd_refri,"refri(s)"]].filter(x=>x[0]).map(x=>"<div class='cB'>"+x[0]+"× "+x[1]+"</div>").join("")+"</div>";
 if(bs.length)h+="<hr><div class='cM'>"+bs.map(b=>"<div class='cB'>"+esc(b.q)+"× "+esc(b.n)+"</div>").join("")+"</div>";
 return h+"<hr><div class='cTo'><span>TOTAL</span><span>"+R(p.total)+"</span></div><div class='cE'>"+esc(p.pagamento)+" · "+(p.pago?"PAGO":"A RECEBER")+"</div></div>"}
function imprimir(html){$("impCss").textContent="@page{"+(papel=="A4"?"size:A4;margin:8mm":"margin:0")+"}";
 const I=$("imp");I.className="p"+papel;I.innerHTML=html;window.print()}
function imprimirPedidos(l){if(!l.length)return;l=[...l].sort((a,b)=>a.numero-b.numero);imprimir(l.map(comanda).join(""));l.forEach(p=>IMPRESSOS.add(p.numero));marcarImpresso(l.map(p=>p.numero))}
const faltam=()=>HJ.filter(p=>!p.impresso&&!espera(p)&&(p.status=="novo"||p.status=="pronto"));
function imprimirFaltam(){imprimirPedidos(faltam())}
async function marcarImpresso(ns){HJ.forEach(p=>{if(ns.includes(p.numero))p.impresso=true});rHoje();if(!TEM_IMP||!db)return;
 const {error}=await db.from("pedidos").update({impresso:true}).in("numero",ns);if(error)erro(error,"Imprimiu, mas não consegui marcar como impresso.")}
/* Impressão automática: junta os pedidos que chegam quase juntos numa impressão só */
const IMPRESSOS=new Set();
function naFila(p){if(p.impresso||!filaSemRepetir(filaImp.map(x=>x.numero),IMPRESSOS,p.numero))return;filaImp.push(p);clearTimeout(tImp);tImp=setTimeout(()=>{const l=filaImp;filaImp=[];imprimirPedidos(l)},1500)}
/* Rede de segurança: se a conexão caiu e um pedido não chegou ao vivo, ele é buscado e impresso aqui (impresso=false) */
async function varrer(){if(!autoImp||!db||!pode("pedidos"))return;
 try{const {data}=await db.from("pedidos").select("*").eq("data",hojeISO()).order("numero",{ascending:false});if(data){HJ=data;rHoje()}}catch(e){return}
 faltam().filter(p=>p.origem=="site").forEach(naFila)}
setInterval(varrer,30000);
function resumo(){const r={n:0,P:0,G:0,tipo:{},carnes:{},adic:{},beb:{}};
 HJ.filter(p=>p.status!="cancelado"&&!espera(p)).forEach(p=>{const it=p.itens||{};
  (it.marmitas||[]).forEach(m=>{r.n++;r[m.tam]++;r.tipo[m.tipo]=(r.tipo[m.tipo]||0)+1;
   (m.carnes||[]).forEach(c=>{const x=r.carnes[c]=r.carnes[c]||{P:0,G:0};x[m.tam]++});(m.adic||[]).forEach(a=>r.adic[a]=(r.adic[a]||0)+1)});
  (it.bebidas||[]).forEach(b=>r.beb[b.n]=(r.beb[b.n]||0)+(Math.max(0,parseInt(b.q,10))||0))});return r}
function resumoHTML(){const r=resumo();if(!r.n)return "<p class='mut'>Nenhum pedido do site hoje ainda.</p>";
 const li=(n,q,sub)=>"<div class='rl'><span>"+esc(n)+(sub?" <small>"+sub+"</small>":"")+"</span><b>"+q+"</b></div>",bloco=(t,o)=>{const e=Object.entries(o).sort((a,b)=>b[1]-a[1]);return e.length?"<div class='rs'>"+t+"</div>"+e.map(([n,q])=>li(n,q)).join(""):""};
 return li("Marmitas",r.n,"P "+r.P+" · G "+r.G)+Object.entries(r.tipo).map(([t,q])=>li(t,q)).join("")+
  "<div class='rs'>Carnes</div>"+Object.entries(r.carnes).sort((a,b)=>b[1].P+b[1].G-a[1].P-a[1].G).map(([n,x])=>li(n,x.P+x.G,"P "+x.P+" · G "+x.G)).join("")+
  bloco("Adicionais",r.adic)+bloco("Bebidas",r.beb)}
function imprimirResumo(){imprimir("<div class='cmd'><div class='cT'>RESUMO DA COZINHA</div><div class='cE' style='text-align:center'>"+DIAS[HOJE]+" "+dataDe(HOJE)+" · "+hora(Date.now())+"</div><hr>"+resumoHTML()+"</div>")}

/* ---------- CARDÁPIO (salva sozinho no banco) ---------- */
let tSalvar=null;
function salvar(){if(!db){nomeP();$("salvo").textContent="Prévia: nada é salvo";$("salvo").className="pill";return}nomeP();$("salvo").textContent="Salvando…";$("salvo").className="pill";clearTimeout(tSalvar);
 tSalvar=setTimeout(async()=>{const {error}=await db.from("cardapio").upsert({id:1,dados:D,atualizado_em:new Date().toISOString()});
  if(error){$("salvo").textContent="Não salvou";erro(error,"Não consegui salvar o cardápio. Verifique a internet.")}else{$("salvo").textContent="Salvo";$("salvo").className="pill ok";limparFotos()}},700)}
function linkCliente(){const b=(D.site||"").trim()||location.href.split("#")[0].split("?")[0].replace(/painel\.html$/,"");return b}
function aba(n){$("t1").classList.toggle("on",n==1);$("t2").classList.toggle("on",n==2);$("ab1").classList.toggle("hid",n!=1);$("ab2").classList.toggle("hid",n!=2)}
function render(){
 const ds=$("days");ds.innerHTML="";for(let w=1;w<=6;w++){const b=document.createElement("button");b.textContent=DIAS[w]+" "+dataDe(w);b.className=(w==diaAdm?"on ":"")+(w==HOJE?"today":"");b.onclick=()=>{diaAdm=w;render()};ds.append(b)}
 const d=D.sem[diaAdm];
 $("aP").value=D.P;$("aG").value=D.G;$("aAd").value=D.ad;$("aS").value=D.suco;$("aR").value=D.ref;$("aH").value=D.ate;$("aCa").value=limiteCanc(D);$("aTc").value=taxaCanc(D);$("aNome").value=D.nome||"";$("aFuso").value=definirFuso(D);$("aW").value=D.w;$("aPix").value=D.pix;$("aSite").value=D.site||"";
 const C=$("aCarnes");C.innerHTML=d.carnes.length?"":'<p class="mut">Nenhuma carne neste dia ainda.</p>';
 d.carnes.forEach((c,i)=>{const r=document.createElement("div");r.className="tg";
  const fb=document.createElement("button");fb.className="fbt";fb.title=c.f?"Trocar foto":"Colocar foto";
  fb.setAttribute("aria-label",(c.f?"Trocar a foto de ":"Pôr foto em ")+c.n);
  if(enviandoF.has(c))fb.textContent="…";else if(c.f){const im=new Image();im.src=c.f;im.alt="";fb.append(im)}else fb.innerHTML=ico("foto");
  fb.onclick=()=>{fotoAlvo=c;$("fFoto").click()};
  const t=document.createElement("div");t.className="tx";t.innerHTML="<b>"+esc(c.n)+"</b> <span class='mut'>"+esc(c.on?c.d:"esgotado")+"</span>";
  if(c.f){const rm=document.createElement("button");rm.className="lnk";rm.textContent="remover foto";rm.onclick=()=>{descartarFoto(c.f);delete c.f;up()};t.append(rm)}
  const w=document.createElement("div");w.className="uAt";const st=document.createElement("small");st.className="estado"+(c.on?"":" esg");st.textContent=c.on?"Tem":"Esgotou";const ch=sw(c.on,()=>{c.on=c.on?0:1;up()});ch.setAttribute("role","switch");ch.setAttribute("aria-checked",String(!!c.on));ch.setAttribute("aria-label",c.n+": "+(c.on?"tem":"esgotou"));w.append(st,ch,lixo(()=>{descartarFoto(c.f);d.carnes.splice(i,1);up()}));r.append(fb,t,w);C.append(r)});
 /* acompanhamentos: todos os já usados na semana viram fichas; tocar liga ou desliga neste dia */
 const A=$("aAcomp");A.innerHTML="";const todos=new Map();[...AC(),...Object.values(D.sem).flatMap(x=>x.acomp)].forEach(a=>{if(!todos.has(a.n.toLowerCase()))todos.set(a.n.toLowerCase(),a)});
 d.acomp.forEach(a=>todos.set(a.n.toLowerCase(),a));
 todos.forEach(a=>{const i=d.acomp.findIndex(x=>x.n.toLowerCase()==a.n.toLowerCase()),b=document.createElement("button");b.type="button";b.className="chip"+(i>=0?" on":"");b.setAttribute("aria-pressed",String(i>=0));
  b.innerHTML=ico(i>=0?"ok":"mais")+"<span>"+esc(a.n)+(a.s?" <small>só "+esc(a.s)+"</small>":"")+"</span>";
  b.onclick=()=>{const k=d.acomp.findIndex(x=>x.n.toLowerCase()==a.n.toLowerCase());k>=0?d.acomp.splice(k,1):d.acomp.push({n:a.n,s:a.s||""});up()};A.append(b)});
 /* repetir: copia o cardápio de outro dia que já tem pratos */
 const CD=$("copiaDe");CD.innerHTML="";for(let w=1;w<=6;w++){if(w==diaAdm||!D.sem[w]||!D.sem[w].carnes.length)continue;const b=document.createElement("button");b.type="button";b.className="chip";b.textContent=DIAS[w];b.title="Copiar o cardápio de "+DIASL[w];b.onclick=()=>copiarDe(w);CD.append(b)}
 if(!CD.children.length)CD.innerHTML="<span class='mut'>nenhum outro dia preenchido</span>";
 /* sugestões: pratos dos outros dias que ainda não estão neste */
 const SG=$("sugP");SG.innerHTML="";const vistos=new Set(d.carnes.map(c=>c.n.toLowerCase()));
 Object.entries(D.sem).forEach(([w,x])=>{if(+w==diaAdm)return;x.carnes.forEach(c=>{const k=c.n.toLowerCase();if(vistos.has(k))return;vistos.add(k);
  const b=document.createElement("button");b.type="button";b.className="chip sug";if(c.f){const im=new Image();im.src=c.f;im.alt="";b.append(im)}else b.insertAdjacentHTML("beforeend",ico("mais"));
  b.insertAdjacentHTML("beforeend","<span>"+esc(c.n)+"</span>");b.onclick=()=>{d.carnes.push({n:c.n,d:c.d||"",on:1,...(c.f?{f:c.f}:{})});up();toast(c.n+" no "+DIAS[diaAdm])};SG.append(b)})});
 $("sugW").classList.toggle("hid",!SG.children.length);
 const HR=$("hrs");HR.innerHTML="";["10:00","10:30","11:00","11:30"].forEach(h=>{const b=document.createElement("button");b.type="button";b.className="chip"+(D.ate==h?" on":"");b.textContent=hh(h);b.onclick=e=>{e.preventDefault();D.ate=h;up()};HR.append(b)});
 [["aSucos","sucos"],["aRefs","refs"]].forEach(([id,k])=>{const E=$(id);E.innerHTML="";D[k].forEach(s=>{const r=document.createElement("div");r.className="tg";r.innerHTML="<span>"+esc(s.n)+"</span>";r.append(sw(s.on,()=>{s.on=s.on?0:1;up()}));E.append(r)})});
 rLogoP();previews()}
function previews(){$("aMsg").textContent=msgGrupo();
 $("waMsg").innerHTML=exemploPedido().replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\*(.+?)\*/g,"<b>$1</b>");$("waHr").textContent=hora(Date.now())}
function msgGrupo(){const d=D.sem[diaAdm];
 return "*CARDÁPIO DIA "+dataDe(diaAdm)+"\n\n"+d.acomp.map(a=>"-"+a.n.toUpperCase()+(a.s?" (Para as marmitas "+a.s+")":"")).join("\n")+"\n\nCARNES\n"+d.carnes.filter(c=>c.on).map(c=>c.n.toUpperCase()+(c.d?" ("+c.d+")":"")).join("\n")+
 "\n\nVALOR DA MARMITA\nPEQUENA "+R(D.P)+"\nGRANDE "+R(D.G)+"\n\nMARMITAS COM ADICIONAL DE CARNE, FRANGO, OVO, ETC... OU DUAS OPÇÕES DE CARNE, AUMENTA "+R(D.ad)+
 "\n\nSUCOS NATURAIS DA FRUTA\n"+D.sucos.filter(s=>s.on).map(s=>s.n).join(", ")+". (300ml) *"+R(D.suco)+" cada."+
 "\n\nREFRIGERANTES\n"+D.refs.filter(s=>s.on).map(s=>s.n).join(", ")+". (350ml) *"+R(D.ref)+
 "\n\nEnvie seu pedido e pagamento com antecedência\nChave Pix "+D.pix+"\nPEDIDOS ATÉ AS "+D.ate.replace(":00","")+" HORAS DA MANHÃ"+(taxaCanc(D)?"\n\n"+txtCanc(D).toUpperCase():"")+"\n\n👉 *Monte seu pedido aqui:*\n"+linkCliente()}
function exemploPedido(){const d=D.sem[diaAdm],cs=d.carnes.filter(c=>c.on).map(c=>c.n);
 const comN=d.acomp.filter(a=>!a.s||a.s=="Normal").map(a=>a.n),comF=d.acomp.filter(a=>!a.s||a.s=="FIT").map(a=>a.n);
 const mar=[{tam:"G",tipo:"Normal",carnes:[cs[0]||"Carne do dia"],adic:[],obs:"",com:comN},{tam:"P",tipo:"FIT",carnes:[cs[1]||cs[0]||"Carne do dia"],adic:[D.adics[2]||"Ovo"],obs:"sem cebola",com:comF.slice(0,Math.max(0,comF.length-1))}];
 const sc=D.sucos.find(s=>s.on);
 return msgPedido(D,{np:"0042",dia:diaAdm,nome:"Maria da Silva",sec:"Recepção",tel:"(00) 00000-0000",marmitas:mar,bebidas:sc?[{n:"Suco de "+sc.n,q:1,p:D.suco}]:[],ent:"Retirar no local",setor:"",pag:"Pix"})}
function up(){salvar();render()}
[["aH","ate"],["aCa","canc"],["aW","w"],["aPix","pix"],["aSite","site"],["aNome","nome"]].forEach(([i,k])=>$(i).oninput=e=>{D[k]=e.target.value;salvar();previews()});
$("aFuso").onchange=e=>{D.fuso=e.target.value;aplicarRestaurante(D);salvar();previews()};
[["aP","P"],["aG","G"],["aAd","ad"],["aS","suco"],["aR","ref"],["aTc","taxaC"]].forEach(([i,k])=>$(i).oninput=e=>{D[k]=+e.target.value||0;salvar();previews()});
function addC(){const n=$("nCN").value.trim();if(!n)return;D.sem[diaAdm].carnes.push({n,d:$("nCD").value.trim(),on:1});$("nCN").value=$("nCD").value="";up();$("nCN").focus()}
function addA(){const n=$("nA").value.trim();if(!n)return;D.sem[diaAdm].acomp.push({n,s:$("nAD").value});$("nA").value="";up();$("nA").focus()}
$("nCD").onkeydown=$("nCN").onkeydown=e=>{if(e.key=="Enter")addC()};$("nA").onkeydown=e=>{if(e.key=="Enter")addA()};
function copiarDe(a){const d=D.sem[diaAdm];if(d.carnes.length&&!confirm("Trocar o cardápio de "+DIASL[diaAdm]+" pelo de "+DIASL[a]+"?"))return;d.carnes.forEach(c=>descartarFoto(c.f));D.sem[diaAdm]=clone(D.sem[a]);up();toast("Copiado de "+DIAS[a])}
/* botões − e + nos preços (passo de 50 centavos) */
[["aP","P"],["aG","G"],["aAd","ad"],["aS","suco"],["aR","ref"],["aTc","taxaC"]].forEach(([i,k])=>{const I=$(i),w=document.createElement("span");w.className="passo";I.replaceWith(w);
 const m=document.createElement("button"),p=document.createElement("button");m.type=p.type="button";m.textContent="−";p.textContent="+";m.setAttribute("aria-label","Diminuir");p.setAttribute("aria-label","Aumentar");
 const muda=v=>{D[k]=Math.max(0,Math.round(((+D[k]||0)+v)*2)/2);I.value=D[k];salvar();previews()};m.onclick=e=>{e.preventDefault();muda(-.5)};p.onclick=e=>{e.preventDefault();muda(.5)};w.append(m,I,p)});
ACOES["ver-site"]=()=>window.open(linkCliente(),"_blank","noopener");
function copiarAnterior(){const a=diaAdm==1?6:diaAdm-1;D.sem[diaAdm].carnes.forEach(c=>descartarFoto(c.f));D.sem[diaAdm]=clone(D.sem[a]);up();toast("Copiado de "+DIAS[a])}
function limparDia(){if(confirm("Apagar carnes e complementos de "+DIAS[diaAdm]+"?")){D.sem[diaAdm].carnes.forEach(c=>descartarFoto(c.f));D.sem[diaAdm]={carnes:[],acomp:[]};up()}}

/* ---------- FOTOS DAS CARNES (Supabase Storage, pasta pública "fotos") ---------- */
let fotoAlvo=null,lixoF=[];const enviandoF=new WeakSet();
const caminhoFoto=u=>(u||"").split("/object/public/fotos/")[1]||"";
/* Foto de celular vem enorme: reduz para no máx. 1000px antes de enviar (fica ~100 KB e abre rápido no 4G) */
function reduzir(file,max=1000,q=.82,tipo="image/jpeg"){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();
 i.onload=()=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);
  c.getContext("2d").drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error("Não consegui ler a imagem")),tipo,q)};
 i.onerror=()=>{URL.revokeObjectURL(u);no(new Error("Não consegui ler a imagem"))};i.src=u})}
$("fFoto").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f&&fotoAlvo)enviarFoto(fotoAlvo,f)};
async function enviarFoto(c,file){enviandoF.add(c);render();
 try{const blob=await reduzir(file),nome="carnes/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+".jpg";
  const {error}=await db.storage.from("fotos").upload(nome,blob,{contentType:"image/jpeg",cacheControl:"31536000"});if(error)throw error;
  descartarFoto(c.f);c.f=db.storage.from("fotos").getPublicUrl(nome).data.publicUrl;enviandoF.delete(c);up();toast("Foto salva ✓")}
 catch(e){enviandoF.delete(c);render();erro(e,/bucket|security|policy/i.test(e.message||"")?"Falta rodar o banco-lotuzz.sql no Supabase para liberar as fotos.":"Não consegui enviar a foto. Verifique a internet.")}}
/* Logo do site (D.logo): PNG reduzido para 400px, guarda a transparência; fica em fotos/logo/ */
function rLogoP(){const P=$("logoPrev");P.innerHTML="";if(D.logo){const i=new Image();i.src=D.logo;i.alt="Logo do site";P.append(i)}else{const i=new Image();i.src="logo.png";i.alt="Logo padrão (Lotuzz)";P.append(i)}$("bLogoRm").classList.toggle("hid",!D.logo)}
$("fLogo").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)enviarLogo(f)};
async function enviarLogo(file){const b=$("bLogo");b.disabled=true;b.textContent="Enviando…";
 try{const blob=await reduzir(file,400,1,"image/png"),nome="logo/"+Date.now()+".png";
  const {error}=await db.storage.from("fotos").upload(nome,blob,{contentType:"image/png",cacheControl:"31536000"});if(error)throw error;
  descartarFoto(D.logo);D.logo=db.storage.from("fotos").getPublicUrl(nome).data.publicUrl;up();toast("Logo trocada ✓")}
 catch(e){erro(e,/bucket|security|policy/i.test(e.message||"")?"Falta rodar o banco-lotuzz.sql no Supabase para liberar as imagens.":"Não consegui enviar a logo. Verifique a internet.")}
 b.disabled=false;b.textContent="Trocar logo"}
function tirarLogo(){if(!D.logo)return;descartarFoto(D.logo);delete D.logo;up();toast("Voltou ao ícone padrão")}
/* Fotos trocadas/removidas só são apagadas do Storage depois que o cardápio salvou, e se nenhum outro dia usa a mesma foto */
function descartarFoto(u){if(u)lixoF.push(u)}
function limparFotos(){const emUso=new Set([D.logo,...Object.values(D.sem).flatMap(d=>d.carnes.map(c=>c.f))]),ps=[...new Set(lixoF.splice(0))].filter(u=>!emUso.has(u)).map(caminhoFoto).filter(Boolean);
 if(ps.length)db.storage.from("fotos").remove(ps).then(r=>r.error&&console.warn(r.error))}

/* ---------- RELATÓRIO ---------- */
function periodo(){const p=$("per").value,h=hojePV(),d=new Date(h.y,h.m-1,h.d);
 if(p=="hoje")return[hojeISO(),hojeISO()];
 if(p=="sem"){const a=new Date(d);a.setDate(d.getDate()-((d.getDay()+6)%7));const b=new Date(a);b.setDate(a.getDate()+6);return[iso(a),iso(b)]}
 if(p=="mes")return[iso(new Date(d.getFullYear(),d.getMonth(),1)),iso(new Date(d.getFullYear(),d.getMonth()+1,0))];
 if(p=="mesAnt")return[iso(new Date(d.getFullYear(),d.getMonth()-1,1)),iso(new Date(d.getFullYear(),d.getMonth(),0))];
 return["2000-01-01","2999-12-31"]}
const custoDe=v=>v.qtd_p*CU.P+v.qtd_g*CU.G+v.qtd_adic*CU.A+v.qtd_suco*CU.S+v.qtd_refri*CU.R+(/Cart/i.test(v.pagamento)?v.total*CU.T/100:0);
let tCu=null;
async function rRel(){
 ["P","G","A","S","R","T"].forEach(k=>{$("c"+k).value=CU[k];$("c"+k).oninput=e=>{CU[k]=+e.target.value||0;desenhar();clearTimeout(tCu);tCu=setTimeout(()=>db.from("config_privada").upsert({id:1,custos:CU}).then(r=>r.error&&erro(r.error)),700)}});
 if(!$("vmD").value)$("vmD").value=hojeISO();if(!$("dDt").value)$("dDt").value=hojeISO();
 if(!pode("relatorio"))return;
 const[a,b]=periodo();
 const [p,d]=await Promise.all([db.from("pedidos").select("*").gte("data",a).lte("data",b).order("numero",{ascending:false}),db.from("despesas").select("*").gte("data",a).lte("data",b).order("data",{ascending:false})]);
 if(p.error||d.error)return erro(p.error||d.error);
 PED=p.data.filter(x=>x.status!="cancelado"&&!espera(x)).map(x=>({...x,total:+x.total}));
 TXS=p.data.filter(x=>x.status=="cancelado"&&taxaDe(x)).map(x=>({...x,taxa:taxaDe(x)}));DESP=d.data.map(x=>({...x,valor:+x.valor}));desenhar()}
function desenhar(){
 /* taxas de cancelamento (pedido cancelado depois do horário) contam como receita e, se não pagas, como "a receber" */
 const tx=TXS,txT=tx.reduce((s,v)=>s+v.taxa.valor,0),txR=tx.filter(v=>!v.taxa.pago).reduce((s,v)=>s+v.taxa.valor,0);
 const vs=PED,ds=DESP,fat=vs.reduce((s,v)=>s+v.total,0)+txT,cus=vs.reduce((s,v)=>s+custoDe(v),0),dsp=ds.reduce((s,x)=>s+x.valor,0),luc=fat-cus-dsp,mar=vs.reduce((s,v)=>s+v.qtd_p+v.qtd_g,0),rec=vs.filter(v=>!v.pago).reduce((s,v)=>s+v.total,0)+txR;
 const k=(t,v,sub,cls)=>"<div class='kpi "+(cls||"")+"'><div class='mut'>"+t+"</div><b>"+v+"</b>"+(sub?"<small>"+sub+"</small>":"")+"</div>";
 $("kpis").innerHTML=k("Faturamento",R(fat),vs.length+" pedidos"+(tx.length?" + taxas":""))+k("Taxas de cancelamento",R(txT),tx.length+" cancelamento(s) após "+hh(limiteCanc(D))+(txR?" · "+R(txR)+" a receber":""),txR?"neg":"")+k("Custo dos itens",R(cus),"conforme seus custos")+k("Despesas",R(dsp),ds.length+" lançamentos")+
  k("Lucro",R(luc),fat?Math.round(luc/fat*100)+"% de margem":"",luc>=0?"pos":"neg")+k("Marmitas vendidas",mar,"P "+vs.reduce((s,v)=>s+v.qtd_p,0)+" · G "+vs.reduce((s,v)=>s+v.qtd_g,0))+
  k("Ticket médio",R(vs.length?(fat-txT)/vs.length:0),"por pedido")+k("A receber",R(rec),"não marcados como pagos",rec?"neg":"");
 const pd={};vs.forEach(v=>pd[v.data]=(pd[v.data]||0)+v.total);tx.forEach(v=>pd[v.data]=(pd[v.data]||0)+v.taxa.valor);const dias=Object.keys(pd).sort(),mx=Math.max(1,...Object.values(pd));
 $("barras").innerHTML=dias.length?dias.map(d=>"<div class='bar'><span>"+br(d)+"</span><div><i style='width:"+(pd[d]/mx*100)+"%'></i></div><b>"+R(pd[d])+"</b></div>").join(""):"<p class='mut'>Nenhuma venda no período.</p>";
 const grupo=f=>{const g={};vs.forEach(v=>f(v,g));return Object.entries(g).sort((x,y)=>y[1]-x[1])};
 const pp=grupo((v,g)=>g[v.pagamento||"—"]=(g[v.pagamento||"—"]||0)+v.total);if(txT)pp.push(["Taxas de cancelamento",txT]);
 $("porPag").innerHTML=pp.map(([n,x])=>"<div class='row'><span>"+esc(n)+"</span><b>"+R(x)+"</b></div>").join("")||"<p class='mut'>—</p>";
 $("porCarne").innerHTML=grupo((v,g)=>(v.carnes||[]).forEach(c=>g[c]=(g[c]||0)+1)).slice(0,6).map(([n,x])=>"<div class='row'><span>"+esc(n)+"</span><b>"+x+"</b></div>").join("")||"<p class='mut'>—</p>";
 const Li=$("lista");Li.innerHTML=vs.length?"":"<p class='mut'>Nenhum pedido neste período.</p>";
 vs.forEach(v=>{const r=document.createElement("div");r.className="row";r.innerHTML="<div><b>Nº "+nP(v.numero)+"</b> · "+br(v.data)+"<div class='mut'>"+esc(v.nome)+" · "+esc((+v.qtd_p||0)+(+v.qtd_g||0))+" marmita(s) · "+esc(v.pagamento)+(v.origem=="balcao"?" · balcão":"")+"</div></div>";
  const w=document.createElement("div");w.style.cssText="display:flex;align-items:center;gap:8px";w.innerHTML="<b>"+R(v.total)+"</b>";
  const pg=document.createElement("button");pg.className="pill"+(v.pago?" ok":"");pg.textContent=v.pago?"Pago":"A receber";
  pg.onclick=async()=>{v.pago=!v.pago;desenhar();const {error}=await db.from("pedidos").update({pago:v.pago}).eq("numero",v.numero);if(error)erro(error)};
  w.append(pg,lixo(async()=>{if(!confirm("Apagar de vez o pedido Nº "+nP(v.numero)+"?"))return;const {error}=await db.from("pedidos").delete().eq("numero",v.numero);if(error)return erro(error);rRel()}));r.append(w);Li.append(r)});
 /* pedidos cancelados depois do horário: só a taxa entra na conta */
 if(tx.length){const t=document.createElement("div");t.className="sec";t.textContent="Taxas de cancelamento";Li.append(t)}
 tx.forEach(v=>{const r=document.createElement("div");r.className="row";r.innerHTML="<div><b>Nº "+nP(v.numero)+"</b> · "+br(v.data)+" <span class='pill pgA2'>cancelado</span><div class='mut'>"+esc(v.nome)+" · taxa por cancelar após "+hh(limiteCanc(D))+(v.taxa.em?" (cancelado às "+hora(v.taxa.em)+")":"")+"</div></div>";
  const w=document.createElement("div");w.style.cssText="display:flex;align-items:center;gap:8px";w.innerHTML="<b>"+R(v.taxa.valor)+"</b>";
  const pg=document.createElement("button");pg.className="pill"+(v.taxa.pago?" ok":"");pg.textContent=v.taxa.pago?"Paga":"A receber";
  pg.onclick=async()=>{v.taxa.pago=!v.taxa.pago;desenhar();const it={...(v.itens||{}),taxa_cancel:{...v.taxa}};v.itens=it;const {error}=await db.from("pedidos").update({itens:it}).eq("numero",v.numero);if(error)erro(error)};
  w.append(pg);r.append(w);Li.append(r)});
 if(!vs.length&&tx.length)Li.firstChild&&Li.firstChild.tagName=="P"&&Li.firstChild.remove();
 const DL=$("despL");DL.innerHTML=ds.length?"":"<p class='mut'>Nenhuma despesa no período.</p>";
 ds.forEach(x=>{const r=document.createElement("div");r.className="row";r.innerHTML="<div>"+esc(x.descricao)+"<div class='mut'>"+br(x.data)+"</div></div>";const w=document.createElement("div");w.style.cssText="display:flex;align-items:center;gap:6px";w.innerHTML="<b>"+R(x.valor)+"</b>";
  w.append(lixo(async()=>{const {error}=await db.from("despesas").delete().eq("id",x.id);if(error)return erro(error);rRel()}));r.append(w);DL.append(r)})}
async function addDesp(){const d=$("dD").value.trim(),v=+$("dV").value;if(!d||!v){toast("Preencha descrição e valor");return}
 const {error}=await db.from("despesas").insert({descricao:d,valor:v,data:$("dDt").value||hojeISO()});if(error)return erro(error);$("dD").value=$("dV").value="";toast("Despesa salva ✓");rRel()}
function totManual(){return (+$("vmP").value||0)*D.P+(+$("vmG").value||0)*D.G+(+$("vmA").value||0)*D.ad+(+$("vmS").value||0)*D.suco+(+$("vmR").value||0)*D.ref}
["vmP","vmG","vmA","vmS","vmR"].forEach(i=>$(i).oninput=()=>$("vmTot").textContent="Total: "+R(totManual()));
async function registrarManual(){const t=totManual();if(!t){toast("Coloque pelo menos um item");return}
 const {error}=await db.from("pedidos").insert({nome:$("vmN").value.trim()||"Balcão",data:$("vmD").value||hojeISO(),qtd_p:+$("vmP").value||0,qtd_g:+$("vmG").value||0,qtd_adic:+$("vmA").value||0,qtd_suco:+$("vmS").value||0,qtd_refri:+$("vmR").value||0,total:t,pagamento:$("vmPg").value,pago:true,status:"entregue",origem:"balcao",entrega:"Balcão"});
 if(error)return erro(error);["vmP","vmG","vmA","vmS","vmR"].forEach(i=>$(i).value=0);$("vmN").value="";$("vmTot").textContent="";toast("Venda salva ✓");rRel();if(pode("pedidos"))carregarHoje()}
function exportCSV(){const l=[["Pedido","Data","Cliente","Marmitas P","Marmitas G","Adicionais","Sucos","Refris","Pagamento","Pago","Origem","Total","Custo","Lucro"].join(";")];const f=x=>x.toFixed(2).replace(".",",");
 PED.forEach(v=>{const c=custoDe(v);l.push([nP(v.numero),br(v.data),v.nome,v.qtd_p,v.qtd_g,v.qtd_adic,v.qtd_suco,v.qtd_refri,v.pagamento,v.pago?"sim":"não",v.origem,f(v.total),f(c),f(v.total-c)].join(";"))});
 TXS.forEach(v=>l.push([nP(v.numero),br(v.data),v.nome,0,0,0,0,0,"Taxa de cancelamento",v.taxa.pago?"sim":"não",v.origem,f(v.taxa.valor),f(0),f(v.taxa.valor)].join(";")));
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+l.join("\n")],{type:"text/csv"}));a.download="vendas-"+$("per").value+"-"+hojeISO()+".csv";document.body.append(a);a.click();a.remove()}

/* ---------- PAGAMENTO ONLINE (configuração do restaurante) ---------- */
let PGC=null;
async function carregarPag(){const {data,error}=await db.from("pagamento_config").select("*").eq("id",1).maybeSingle();
 if(error||!data){PGC=null;avisoPag("Falta rodar o arquivo <b>banco-lotuzz.sql</b> no Supabase (SQL Editor). Sem ele não dá para ligar o pagamento online.");rPagCfg();return}
 PGC=data;avisoPag("");rPagCfg()}
function avisoPag(h){$("pgAviso").innerHTML=h;$("pgAviso").classList.toggle("hid",!h)}
/* S4: o painel nunca recebe o token; só sabe se existe, os 4 últimos caracteres e se é de teste */
function rPagCfg(){const c=PGC||{},tem=!!c.tem_token,on=!!(c.ativo&&tem);
 $("pgAtivo").classList.toggle("on",on);$("pgPix").classList.toggle("on",c.aceita_pix!==false);$("pgCar").classList.toggle("on",c.aceita_cartao!==false);$("pgEnt").classList.toggle("on",c.aceita_entrega!==false);
 $("pgEst").textContent=on?(c.token_teste?"● Ligado (modo teste)":"● Ligado"):tem?"Desligado":"Falta o token";$("pgEst").className="pill"+(on?" ok":"");
 $("pgAtivoTx").textContent=on?"Ligado: os clientes já veem “Pagar agora pelo site”.":tem?"Desligado: o site mostra só as formas de pagamento de sempre.":"Cole o token do Mercado Pago (passo 1) para poder ligar.";
 $("pgTokAtual").textContent=tem?"(salvo: termina em …"+(c.token_fim||"")+")":"(nenhum salvo)";$("pgApaga").classList.toggle("hid",!tem)}
async function salvarPag(campos){if(!PGC){toast("Rode o banco-lotuzz.sql primeiro");return false}
 const {error}=await db.from("pagamento_config").update(campos).eq("id",1);
 if(error){erro(error,"Não consegui salvar: "+(error.message||"verifique a internet."));return false}Object.assign(PGC,campos);rPagCfg();return true}
async function salvarToken(){const t=$("pgTok").value.trim().replace(/\s+/g,"");
 if(!/^(APP_USR|TEST)-[\w-]{20,}$/.test(t)){toast("Esse não parece um Access Token (começa com APP_USR- ou TEST-)");$("pgTok").focus();return}
 if(/^APP_USR-[0-9a-f]{8}-[0-9a-f]{4}-/.test(t)&&t.length<60){toast("Isso parece a Public Key. Copie o Access Token.");return}
 const {error}=await db.rpc("salvar_token_mp",{t});if(error){erro(error,"Não consegui salvar: "+(error.message||""));return}
 $("pgTok").value="";toast("Token salvo ✓");await carregarPag();testarPag()}
async function apagarToken(){if(!confirm("Apagar o token? O pagamento online será desligado."))return;
 const {error}=await db.rpc("apagar_token_mp");if(error){erro(error);return}toast("Token apagado");carregarPag()}
function mostrarTok(){const i=$("pgTok");i.type=i.type=="password"?"text":"password"}
async function msgErroFn(error){try{const j=await error.context.json();return j.erro||j.message||""}catch(e){return ""}}
async function testarPag(){const T=$("pgTeste");T.className="mut";T.textContent="Testando…";
 const {data,error}=await db.functions.invoke("pagamento",{body:{acao:"testar"}});
 if(error){const m=await msgErroFn(error),st=error.context&&error.context.status;T.className="mut ruimTx";
  T.innerHTML=(!st||st==404)?"A função <b>pagamento</b> ainda não foi criada no Supabase. Siga a PARTE 6 do GUIA.txt.":
   st==401&&!m?"A função existe, mas falta desligar “Verify JWT” nela (GUIA, PARTE 6).":
   /401|unauthor|invalid.*token/i.test(m)?"O Mercado Pago recusou o token. Confira se copiou o Access Token inteiro.":esc(m||"Não consegui testar agora.");return false}
 T.className="mut okTx";T.innerHTML="Conectado à conta <b>"+esc(data.conta)+"</b>"+(data.email?" ("+esc(data.email)+")":"")+(data.teste?" — <b>modo teste</b> (sem dinheiro de verdade)":"");return true}
async function trocarAtivo(){if(!PGC)return toast("Rode o banco-lotuzz.sql primeiro");
 if(PGC.ativo){await salvarPag({ativo:false});toast("Pagamento online desligado");return}
 if(!PGC.tem_token){toast("Cole e salve o token primeiro");$("pgTok").focus();return}
 if(!PGC.aceita_pix&&!PGC.aceita_cartao){toast("Ligue Pix ou cartão no passo 2");return}
 $("pgAtivoTx").textContent="Testando a conexão…";
 if(await testarPag()){await salvarPag({ativo:true});toast("Pagamento online ligado ✓")}else rPagCfg()}
async function trocarOp(k){if(!PGC)return toast("Rode o banco-lotuzz.sql primeiro");const v=PGC[k]===false;
 if(!v&&k!="aceita_entrega"&&!(k=="aceita_pix"?PGC.aceita_cartao:PGC.aceita_pix)){toast("Deixe pelo menos Pix ou cartão ligado");return}
 await salvarPag({[k]:v})}

/* ---------- USUÁRIOS (só o dono) ---------- */
let USR=[];
const PRESETS=[["Atendente / cozinha",["pedidos"]],["Atendente + balcão",["pedidos","balcao"]],["Gerente",["pedidos","cardapio","balcao","relatorio"]],["Tudo (menos usuários)",PERMS.map(p=>p[0])],["Nenhum",[]]];
async function chamarFn(body){const {data,error}=await db.functions.invoke("pagamento",{body});
 if(error){const m=await msgErroFn(error),st=error.context&&error.context.status;throw new Error(m||(!st||st==404?"A função “pagamento” não está instalada no Supabase (GUIA, PARTE 6).":"Erro "+st))}return data}
function permsBox(alvo,obj,onChange,travado){alvo.innerHTML="";PERMS.forEach(([k,t,d])=>{const l=document.createElement("label");
 const b=sw(travado||!!obj[k],()=>{if(travado)return;obj[k]=!obj[k];b.classList.toggle("on",obj[k]);onChange&&onChange()});if(travado)b.disabled=true;
 const tx=document.createElement("span");tx.innerHTML="<b>"+t+"</b><br><span class='mut'>"+d+"</span>";l.append(tx,b);l.onclick=e=>{if(e.target==l)b.click()};alvo.append(l)})}
let NOVO={};
function rNovo(){permsBox($("nuP"),NOVO);const P=$("nuPres");P.innerHTML="";PRESETS.forEach(([n,ks])=>{const b=document.createElement("button");b.className="btn sm o";b.textContent=n;b.onclick=()=>{NOVO=Object.fromEntries(PERMS.map(p=>[p[0],ks.includes(p[0])]));rNovo()};P.append(b)})}
async function carregarUsuarios(){rNovo();const {data,error}=await db.from("usuarios_painel").select("*").order("super",{ascending:false}).order("criado_em");
 if(error){$("usrAviso").innerHTML="Falta rodar o arquivo <b>banco-lotuzz.sql</b> no Supabase.";$("usrAviso").classList.remove("hid");$("usrL").innerHTML="";return}
 $("usrAviso").classList.add("hid");USR=data;rUsuarios()}
async function salvarUsr(u,campos){const {error}=await db.from("usuarios_painel").update(campos).eq("user_id",u.user_id);if(error){erro(error,"Não consegui salvar: "+(error.message||""));carregarUsuarios();return}Object.assign(u,campos);toast("Salvo ✓")}
function rUsuarios(){const L=$("usrL");L.innerHTML="";
 USR.forEach(u=>{const c=document.createElement("div");c.className="usr"+(u.ativo?"":" off")+(u.super?" dono":"");const p={...(u.permissoes||{})};
  const nenhuma=!u.super&&!PERMS.some(x=>p[x[0]]);
  c.innerHTML="<div class='uh'><span class='av sm' aria-hidden='true'>"+esc(((u.nome||u.email).trim()[0]||"?").toUpperCase())+"</span><div class='uw'><b>"+esc(u.nome||u.email.split("@")[0])+"</b>"+(u.super?" <span class='pill dono'>Dono · acesso total</span>":!u.ativo?" <span class='pill'>desativado</span>":nenhuma?" <span class='pill'>sem acesso</span>":"")+"<div class='mut'>"+esc(u.email)+"</div></div></div>";
  if(!u.super){const w=document.createElement("div");w.style.cssText="display:flex;gap:8px;align-items:center";const t=document.createElement("span");t.className="mut";t.textContent="Ativo";
   w.append(t,sw(u.ativo,()=>salvarUsr(u,{ativo:!u.ativo}).then(rUsuarios)));c.firstChild.append(w)}
  const g=document.createElement("div");g.className="perms";c.append(g);permsBox(g,p,()=>salvarUsr(u,{permissoes:{...p}}),u.super);
  const a=document.createElement("div");a.className="uAc";
  const bt=(t,fn)=>{const b=document.createElement("button");b.className="btn sm o";b.textContent=t;b.onclick=fn;a.append(b)};
  bt("Mudar nome",()=>{const n=prompt("Nome de "+u.email+":",u.nome||"");if(n!=null)salvarUsr(u,{nome:n.trim().slice(0,60)}).then(rUsuarios)});
  bt("Trocar senha",async()=>{const s=prompt("Nova senha para "+u.email+" (mínimo 8 caracteres):");if(!s)return;if(s.length<8)return toast("A senha precisa ter pelo menos 8 caracteres");
   try{await chamarFn({acao:"usuario_senha",user_id:u.user_id,senha:s});toast("Senha trocada ✓")}catch(e){toast(e.message)}});
  if(!u.super)bt("Excluir",async()=>{if(!confirm("Excluir o login "+u.email+"? A pessoa não consegue mais entrar."))return;
   try{await chamarFn({acao:"usuario_excluir",user_id:u.user_id});toast("Usuário excluído");carregarUsuarios()}catch(e){toast(e.message)}});
  c.append(a);L.append(c)})}
async function criarUsuario(){const email=$("nuE").value.trim(),senha=$("nuS").value,nome=$("nuN").value.trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast("Coloque um e-mail válido");$("nuE").focus();return}
 if(senha.length<8){toast("A senha precisa ter pelo menos 8 caracteres");$("nuS").focus();return}
 if(!PERMS.some(p=>NOVO[p[0]])&&!confirm("Criar sem nenhuma permissão? A pessoa vai entrar e ver “Sem acesso”."))return;
 $("nuBtn").disabled=true;$("nuBtn").textContent="Criando…";
 try{await chamarFn({acao:"usuario_criar",email,senha,nome,permissoes:NOVO});toast("Usuário criado ✓");["nuE","nuS","nuN"].forEach(i=>$(i).value="");NOVO={};carregarUsuarios()}
 catch(e){toast(e.message)}
 $("nuBtn").disabled=false;$("nuBtn").textContent="Criar usuário"}

/* ---------- BOTÕES: data-acao no HTML → função aqui (a CSP não deixa script no meio da página) ---------- */
Object.assign(ACOES,{"login-email":loginEmail,sair,"ver-site":()=>window.open(linkCliente(),"_blank","noopener"),modo:n=>modo(+n),
 "imprimir-faltam":imprimirFaltam,"trocar-auto":trocarAuto,"imprimir-resumo":imprimirResumo,"copiar-anterior":copiarAnterior,"limpar-dia":limparDia,
 "add-carne":addC,"add-acomp":addA,"trocar-logo":()=>$("fLogo").click(),"tirar-logo":tirarLogo,aba:n=>aba(+n),
 "copiar-grupo":()=>cp(msgGrupo()),"copiar-link":()=>cp(linkCliente()),"copiar-exemplo":()=>cp(exemploPedido()),
 "registrar-manual":registrarManual,exportar:exportCSV,"add-desp":addDesp,"trocar-ativo":trocarAtivo,"salvar-token":salvarToken,
 "testar-pag":testarPag,"mostrar-tok":mostrarTok,"apagar-token":apagarToken,"trocar-op":k=>trocarOp(k),"criar-usuario":criarUsuario});
$("papel").onchange=trocarPapel;$("per").onchange=rRel;
iniciar();

/* ---------- NOME DO RESTAURANTE NO CABEÇALHO ---------- */
function nomeP(){aplicarRestaurante(D);const e=$("nomePainel");if(e)e.textContent=nomeRest(D)}
/* ---------- MODO PRÉVIA (sem banco configurado): painel com dados de exemplo, nada é salvo ---------- */
function pedidosExemplo(){const h=hojeISO(),agora=Date.now(),m=(tam,tipo,carnes,com)=>({nome:"",tam,tipo,carnes,adic:[],obs:"",tira:[],com});
 const P=(numero,min,nome,marm,beb,pagamento,status,pago)=>({numero,criado_em:new Date(agora-min*60000).toISOString(),data:h,nome,origem:"site",impresso:status!="novo",
  itens:{marmitas:marm,bebidas:beb,cliente:{secretaria:"",telefone:"(00) 00000-0000"}},qtd_p:marm.filter(x=>x.tam=="P").length,qtd_g:marm.filter(x=>x.tam=="G").length,qtd_adic:0,qtd_suco:beb.length,qtd_refri:0,
  carnes:marm.flatMap(x=>x.carnes),total:marm.reduce((s,x)=>s+(x.tam=="P"?D.P:D.G),0)+beb.reduce((s,b)=>s+b.q*b.p,0),pagamento,entrega:"Retirar no local",pago,status,pg_status:pago?"aprovado":""});
 return [P(3,4,"Ana Souza",[m("G","Comum",["Frango grelhado"],["Arroz","Feijão","Salada de alface"])],[{n:"Suco de Laranja",q:1,p:D.suco}],"Pix (online)","novo",true),
  P(2,18,"Bruno Lima",[m("P","FIT",["Peixe assado"],["Arroz","Abóbora assada"])],[],"Pagar na retirada","pronto",false),
  P(1,35,"Carla Mendes",[m("G","Comum",["Bife acebolado"],["Arroz","Feijão","Farofa"]),m("P","Comum",[],["Macarrão","Salada de alface"])],[],"Cartão de crédito (online)","entregue",true)]}
function abrirPrevia(){const f=$("previa");if(f)f.classList.remove("hid");D=cardapioExemplo(clone(BASE));
 EU={ativo:true,super:false,previa:true,permissoes:{pedidos:true,cardapio:true}};
 $("nav").classList.remove("hid");$("adm").classList.remove("hid");$("uMail").textContent="nada é salvo";$("uOla").textContent="Modo prévia";$("uAv").textContent="L";
 ABAS.forEach(([b,,ok])=>$(b).classList.toggle("hid",!ok()));$("relBal").classList.add("hid");$("avisoAt").classList.add("hid");
 $("papel").value=papel;$("autoImp").classList.toggle("on",autoImp);nomeP();HJ=pedidosExemplo();render();rHoje();
 modo(0)}
