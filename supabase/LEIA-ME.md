# Lotuzz: banco de dados

## Use este: `banco-lotuzz.sql` (13/12/2026)
Banco completo para um projeto **novo** do Supabase, já com as correções S2, S3 e S4 do levantamento.
1. Supabase > SQL Editor > New query > colar o `banco-lotuzz.sql` inteiro > Run.
2. No fim do arquivo (bloco 10), trocar o e-mail do dono e rodar só aquele bloco.
3. Authentication > Sign In / Providers: desligar "Allow new users to sign up" (os logins são criados pelo dono na aba Usuários).
4. Publicar a função `functions/pagamento/index.ts` (Edge Functions, "Verify JWT" desligado).
5. Abrir o `diagnostico.html` do site para conferir.

O que ele garante:
- **S2:** cada tabela confere a permissão do login no banco (`eu_pode`). Login sem cadastro no painel não vê nada; ninguém vira dono pelo painel; a cozinha muda só status, pago, impresso e a taxa de cancelamento (com teto).
- **S3:** `criar_pedido` recebe só as escolhas e confere tudo no cardápio do dia (prato ligado, adicional existente, bebida ligada, horário, telefone). O preço sai do banco; venda de balcão também é recalculada.
- **S4:** o token do Mercado Pago fica em `pagamento_segredo`, que nenhum login lê. O painel grava com `salvar_token_mp` e vê só os 4 últimos caracteres.

Teste: `testar-banco.mjs` roda o arquivo num Postgres de teste (PGlite) e confere 41 casos. Resultado em 13/12: 41 de 41.

---
