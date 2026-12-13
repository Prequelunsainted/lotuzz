/* aplica o tema escolhido antes de a página aparecer (evita piscar); fica em arquivo por causa da CSP */
try{var t=localStorage.getItem("lotuzz_tema");if(t=="claro")document.documentElement.dataset.theme="light";else if(t=="escuro")document.documentElement.dataset.theme="dark"}catch(e){}
