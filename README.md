<p align="center"><img src="marca/icone-1024.png" alt="Lotuzz" width="160"></p>

<h1 align="center">Lotuzz</h1>
<p align="center">Pedidos online para marmitarias e restaurantes: o cliente monta a marmita no celular e a cozinha recebe tudo num painel.</p>

<p align="center">
  <img src="docs/telas/site-celular-creme.png" alt="Site do cliente no celular" width="260">
  &nbsp;
  <img src="docs/telas/site-computador-creme.png" alt="Site do cliente no computador" width="520">
</p>

## O que faz

**Site do cliente**
- O prato do dia aparece primeiro, com o horário limite e o preço.
- A marmita é montada por partes: prato (até 2), tamanho, tipo (Normal ou FIT), acompanhamentos que se riscam com um toque e extras.
- Cada marmita vai para a comanda, que pode ser editada antes de fechar. Dá para pôr até 15 marmitas e bebidas.
- O pedido é fechado com uma pergunta por vez: pagamento, nome, telefone e revisão.
- O pagamento pode ser online (Pix ou cartão, pelo Mercado Pago) ou na retirada.
- Tem tema claro e escuro, e funciona como app no celular (PWA).

**Painel do restaurante**
- Os pedidos chegam ao vivo, numa fileira de comandas (novos, prontos, entregues), com impressão em bobina.
- O cardápio da semana é preenchido rápido:
  - repetir o cardápio de outro dia;
  - pratos da semana sugeridos com a foto;
  - acompanhamentos que ligam e desligam;
  - chave Tem/Esgotou em cada prato.
- Relatórios, pagamento online e usuários com permissões.

<p align="center"><img src="docs/telas/painel-computador-creme.png" alt="Painel de pedidos" width="720"></p>

## Como é feito

- HTML, CSS e JavaScript puros, sem build.
- [Supabase](https://supabase.com) para banco, login, fotos e tempo real.
- Uma Edge Function para o Mercado Pago.
- Hospedagem estática (Netlify), com `_headers` (CSP) e `_redirects`.

Segurança no banco:
- **RLS com permissão por usuário.** Cada login só acessa o que tiver permissão para acessar.
- **Preço calculado pelo próprio banco.** A função `criar_pedido` confere cada item no cardápio do dia e calcula o valor; o preço que vem do navegador não é usado.
- **Token do Mercado Pago fora do alcance.** Ele fica numa tabela que nenhum login consegue ler.

## Testar na sua máquina

Com `config.js` vazio, o site e o painel abrem em **modo prévia**: cardápio de exemplo e nenhum pedido é enviado.

```bash
npx serve .          # ou qualquer servidor estático
node --test          # testes do código comum
```

Para usar de verdade, siga [`supabase/LEIA-ME.md`](supabase/LEIA-ME.md):
1. Crie um projeto no Supabase e rode `banco-lotuzz.sql`.
2. Preencha `config.js` com a URL e a chave **publicável**.
3. Publique a função `pagamento`.

## Créditos

- As fotos de exemplo são do Pexels; veja [`fotos-exemplo/CREDITOS.md`](fotos-exemplo/CREDITOS.md).
- As regras do visual estão em [`docs/regras-visuais.md`](docs/regras-visuais.md).

## Licença

© 2026 Lucas Gabriel. Todos os direitos reservados. O código está visível para portfólio, mas não pode ser copiado, modificado nem vendido sem autorização.
