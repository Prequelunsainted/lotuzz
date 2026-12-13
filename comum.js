/* Código compartilhado entre o site do cliente (index.html) e o painel (painel.html) */
const DIAS=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"],DIASL=["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
const AC=()=>[{n:"Arroz",s:""},{n:"Feijão",s:""},{n:"Macarrão",s:""},{n:"Farofa",s:""},{n:"Abóbora assada",s:"FIT"},{n:"Cenoura com espinafre",s:""},{n:"Salada de alface",s:""}];
/* ---------- RESTAURANTE: nome, fuso e chaves do aparelho (Lotuzz) ---------- */
const FUSO_PADRAO="America/Sao_Paulo";
let FUSO=FUSO_PADRAO;
function fusoValido(f){if(typeof f!="string"||!f.trim())return false;try{new Intl.DateTimeFormat("en",{timeZone:f.trim()});return true}catch(e){return false}}
/* define o fuso do restaurante (vem da configuração); inválido ou vazio → horário de Brasília */
function definirFuso(D){FUSO=fusoValido(D&&D.fuso)?D.fuso.trim():FUSO_PADRAO;return FUSO}
const nomeRest=D=>{const n=String((D&&D.nome)||"").trim().slice(0,60);return n||"Lotuzz"};
const chave=k=>"lotuzz_"+k;
/* configuração padrão neutra: o dono preenche nome, WhatsApp, Pix, preços e horários no painel */
const BASE={nome:"",fuso:FUSO_PADRAO,ate:"10:00",canc:"09:30",taxaC:5,w:"",pix:"",P:15,G:20,ad:5,suco:5,ref:6,site:"",
 sucos:["Graviola","Goiaba","Laranja","Cupuaçu","Abacaxi com hortelã","Maracujá","Limão","Uva integral","Cajá"].map(n=>({n,on:1})),
 refs:["Coca zero","Coca original","Fanta laranja","Fanta uva","Schweppes"].map(n=>({n,on:1})),
 adics:["Carne","Frango","Ovo"],
 sem:{1:{carnes:[],acomp:AC()},2:{carnes:[],acomp:AC()},3:{carnes:[],acomp:AC()},
  4:{carnes:[{n:"Lasanha de carne",d:"",on:1},{n:"Bife a cavalo",d:"Acompanha ovo e batata frita",on:1},{n:"Peixe frito",d:"Tambaqui sem espinha",on:1}],acomp:AC()},
  5:{carnes:[],acomp:AC()},6:{carnes:[],acomp:[]}}};
const clone=o=>JSON.parse(JSON.stringify(o));
const $=id=>document.getElementById(id);
const R=v=>"R$ "+Number(v).toFixed(2).replace(".",",");
/* Relógio do servidor: aparelho com data/hora errada não pode mudar o "hoje".
   DESVIO = hora do servidor (cabeçalho Date do Netlify) − hora do aparelho. Só corrige se errar mais de 1 minuto. */
let DESVIO=0;
const agoraReal=()=>new Date(Date.now()+DESVIO);
async function acertarRelogio(){
 try{const r=await fetch(location.pathname.replace(/[^/]*$/,"")+"icone.svg?t="+Date.now(),{method:"HEAD",cache:"no-store"}),s=Date.parse(r.headers.get("date")||"");
  if(s){const d=s-Date.now();DESVIO=Math.abs(d)>60000?d:0;if(DESVIO)console.warn("Relógio deste aparelho errado em "+Math.round(DESVIO/60000)+" min; usando a hora do servidor")}}catch(e){}
 HOJE=diaSemana()}
/* "Hoje" é sempre a data no fuso do restaurante (FUSO) */
const hojePV=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:FUSO,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(agoraReal()).map(x=>[x.type,x.value]));return {y:+p.year,m:+p.month,d:+p.day}};
const diaSemana=()=>{const h=hojePV();return new Date(Date.UTC(h.y,h.m-1,h.d)).getUTCDay()};
let HOJE=diaSemana();
const dataDe=w=>{const h=hojePV(),d=new Date(Date.UTC(h.y,h.m-1,h.d+(w-HOJE)));return String(d.getUTCDate()).padStart(2,"0")+"/"+String(d.getUTCMonth()+1).padStart(2,"0")};
/* hora (HH:MM) de um momento qualquer, sempre no fuso do restaurante */
const horaFuso=t=>new Intl.DateTimeFormat("pt-BR",{timeZone:FUSO,hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(t));
function toast(t){const e=document.createElement("div");e.className="toast";e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),1800)}
function cp(t){navigator.clipboard.writeText(t).then(()=>toast("Copiado ✓"),()=>prompt("Copie:",t))}
/* protege qualquer texto antes de ir para o HTML (os 5 caracteres especiais) */
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
/* ícones de traço (sem emoji na tela) */
const ICONES={lixo:"<path d='M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'/>",impr:"<path d='M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z'/>",
 zap:"<path d='M4 20l1.3-4A8 8 0 1 1 8 18.7z'/>",seta:"<path d='M5 12h14M13 6l6 6-6 6'/>",volta:"<path d='M19 12H5M11 6l-6 6 6 6'/>",
 email:"<rect x='3' y='5' width='18' height='14' rx='2.5'/><path d='M3.5 6.5 12 13l8.5-6.5'/>",lista:"<path d='M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'/>",
 livro:"<path d='M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20'/>",grafico:"<path d='M4 20V10M10 20V4M16 20v-7M22 20H2'/>",
 cartao:"<rect x='3' y='6' width='18' height='12' rx='2.5'/><path d='M3 10h18M6.5 14.5h4'/>",pessoas:"<circle cx='9' cy='8' r='3.5'/><path d='M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6'/>",
 sair:"<path d='M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10'/>",site:"<path d='M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'/>",
 foto:"<rect x='3' y='6' width='18' height='14' rx='2.5'/><circle cx='12' cy='13' r='3.5'/><path d='M8.5 6l1.5-2.5h4L15.5 6'/>",mais:"<path d='M12 5v14M5 12h14'/>",
 ok:"<path d='M5 12.5l4.5 4.5L19 7.5'/>",x:"<path d='M6 6l12 12M18 6L6 18'/>"};
const ico=n=>"<svg class='ic' viewBox='0 0 24 24' aria-hidden='true'>"+(ICONES[n]||"")+"</svg>";
/* cliques: botões com data-acao chamam a função registrada em ACOES (sem onclick no HTML, por causa da CSP) */
const ACOES={};
if(typeof document.addEventListener=="function")document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-acao]");if(!b||b.disabled)return;const f=ACOES[b.dataset.acao];if(f)f(b.dataset.arg,b,e)});
/* foto: sem valor = opção só com texto · "" = espaço vazio no lugar da foto · endereço = miniatura da foto */
function opt(b,s,on,fn,dis,foto){const e=document.createElement("button");e.className="opt"+(on?" on":"")+(dis?" dis":"");const t="<b>"+esc(b)+"</b>"+(s?"<small>"+esc(s)+"</small>":"");
 if(foto==null)e.innerHTML=t;
 else{e.classList.add("cf");e.innerHTML="<span class='th'></span><span>"+t+"</span>";if(foto){const i=new Image();i.alt="";i.loading="lazy";i.onerror=()=>{i.remove();e.classList.add("semF")};i.src=foto;e.firstChild.append(i)}else e.classList.add("semF")}
 if(!dis)e.onclick=fn;return e}
function sec(t){const e=document.createElement("div");e.className="sec";e.innerHTML=t;return e}
function grid(){const e=document.createElement("div");e.className="opts";return e}
function precoM(D,m){if(!m.tam)return 0;return (m.tam=="P"?D.P:D.G)+Math.max(0,m.carnes.length-1)*D.ad+m.adic.length*D.ad}
/* horário no fuso do restaurante, para não depender do relógio do celular do cliente */
function agoraPV(){const p=new Intl.DateTimeFormat("en-GB",{timeZone:FUSO,hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(agoraReal());
 return +p.find(x=>x.type=="hour").value%24*60+ +p.find(x=>x.type=="minute").value}
function aberto(D){const [h,m]=D.ate.split(":").map(Number);return agoraPV()<h*60+m}
/* Modelo da mensagem do pedido — usado pelo cliente para enviar e pelo painel para pré-visualizar */
function msgPedido(D,p){
 let t=0,m="*PEDIDO Nº "+p.np+"*\n📅 "+DIAS[p.dia]+" "+dataDe(p.dia)+"\n👤 "+p.nome+(p.sec?"\n🏢 "+p.sec:"")+(p.tel?"\n📞 "+p.tel:"")+"\n";
 p.marmitas.forEach((x,k)=>{const v=precoM(D,x);t+=v;
  m+="\n🍱 *Marmita "+(k+1)+(x.nome?" — "+x.nome:"")+"* – "+(x.tam=="P"?"Pequena":"Grande")+" "+x.tipo+" ("+R(v)+")\n   "+(x.carnes.join(" + ")||"Sem carne")+"\n   Com: "+(x.com.join(", ")||"nenhum complemento")+(x.adic.length?"\n   Adicional: "+x.adic.join(", "):"")+(x.obs?"\n   Obs: "+x.obs:"")});
 if(p.bebidas.length){m+="\n\n🥤 Bebidas";p.bebidas.forEach(b=>{t+=b.q*b.p;m+="\n• "+b.q+"× "+b.n+" ("+R(b.q*b.p)+")"})}
 m+="\n\n*Total: "+R(t)+"*\n📍 "+p.ent+(p.setor?": "+p.setor:"")+"\n💳 "+p.pag;
 if(p.pag=="Pix")m+="\n(comprovante em seguida)";
 if(taxaCanc(D))m+="\n\n⚠️ "+txtCanc(D);
 return m}
/* ---------- TEMA: claro, escuro ou o do sistema (preferência guardada só neste aparelho) ---------- */
const TEMAS=[["claro","Claro","<circle cx='12' cy='12' r='4'/><path d='M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6'/>"],
 ["escuro","Escuro","<path d='M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'/>"],
 ["sistema","Sistema","<rect x='3' y='4.5' width='18' height='12' rx='2'/><path d='M8.5 20h7M12 16.5V20'/>"]];
const escuroSistema=matchMedia("(prefers-color-scheme: dark)");
function lerTema(){try{return localStorage.getItem(chave("tema"))||"sistema"}catch(e){return "sistema"}}
function aplicarTema(t){const r=document.documentElement;if(t=="claro")r.dataset.theme="light";else if(t=="escuro")r.dataset.theme="dark";else delete r.dataset.theme;
 const esc=t=="escuro"||(t=="sistema"&&escuroSistema.matches),m=document.querySelector('meta[name="theme-color"]');if(m)m.content=esc?"#0F1A16":"#F7F2E8"}
function montarTema(){const E=$("tema");if(!E)return;const t=lerTema();E.innerHTML="";
 TEMAS.forEach(([v,n,ic])=>{const b=document.createElement("button");b.type="button";b.title="Tema: "+n;b.setAttribute("aria-label","Tema "+n.toLowerCase());b.setAttribute("aria-pressed",String(v==t));
  b.innerHTML="<svg viewBox='0 0 24 24' aria-hidden='true'>"+ic+"</svg><span class='tn'>"+n+"</span>";
  b.onclick=()=>{try{localStorage.setItem(chave("tema"),v)}catch(e){}aplicarTema(v);montarTema()};E.append(b)})}
aplicarTema(lerTema());montarTema();
if(escuroSistema.addEventListener)escuroSistema.addEventListener("change",()=>aplicarTema(lerTema()));
/* ---------- CANCELAMENTO: grátis até D.canc (09:30); depois, taxa D.taxaC (R$ 5,00) ---------- */
const limiteCanc=D=>D.canc||"09:30";
const taxaCanc=D=>Math.max(0,+(D.taxaC??5)||0);
const hh=t=>(t||"").replace(":","h");
function txtCanc(D){return "Cancelamento de marmita pode ser feito até às "+hh(limiteCanc(D))+". Após esse horário será cobrada taxa de "+R(taxaCanc(D))+"."}
/* já passou do horário de cancelar sem taxa? (hora do restaurante, acertada pelo servidor) */
function cancComTaxa(D){const [h,m]=limiteCanc(D).split(":").map(Number);return taxaCanc(D)>0&&agoraPV()>=h*60+m}
/* ---------- IMPRESSÃO SEM REPETIR: o mesmo pedido pode chegar pelo tempo real e pela recarga ---------- */
function filaSemRepetir(fila,jaImpressos,numero){if(fila.includes(numero)||jaImpressos.has(numero))return false;fila.push(numero);return true}
/* ---------- MODO PRÉVIA: cardápio de exemplo em todos os dias (só quando não há banco) ---------- */
/* fotos de exemplo: Pexels, uso livre (créditos em fotos-exemplo/CREDITOS.md) */
function cardapioExemplo(D){const F=n=>"fotos-exemplo/"+n+".webp";
 const ex=[{n:"Frango grelhado",d:"Com molho de ervas",on:1,f:F("frango-grelhado")},{n:"Bife acebolado",d:"",on:1,f:F("bife-acebolado")},{n:"Peixe assado",d:"Filé sem espinha",on:1,f:F("peixe-assado")},{n:"Strogonoff de frango",d:"",on:1,f:F("strogonoff-de-frango")}];
 for(let d=0;d<=6;d++)D.sem[d]={carnes:clone(ex),acomp:AC()};D.ate="23:59";D.canc="23:59";return D}
/* ---------- MODO DO SITE: "previa" (sem configuração), "erro" (configurado, mas a biblioteca do banco não carregou) ou "banco" ---------- */
const modoDoSite=(configOk,libOk)=>!configOk?"previa":libOk?"banco":"erro";
/* aplica a configuração do restaurante antes de qualquer conta de horário: fuso e "hoje" nesse fuso */
function aplicarRestaurante(D){definirFuso(D);HOJE=diaSemana();return FUSO}
