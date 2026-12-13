/* aplica o tema antes de a página aparecer (evita piscar); fica em arquivo por causa da CSP.
   Padrão: claro (creme, verde e ameixa). Escuro ou "sistema" só se a pessoa escolher. */
try{var t=localStorage.getItem("lotuzz_tema");if(t=="escuro")document.documentElement.dataset.theme="dark";else if(t!="sistema")document.documentElement.dataset.theme="light"}catch(e){document.documentElement.dataset.theme="light"}
