import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// carrega comum.js (script de navegador) num contexto com o mínimo de navegador
function carregar() {
  const mem = new Map();
  const ctx = {
    document: { getElementById: () => null, documentElement: { dataset: {} }, querySelector: () => null, createElement: () => ({}) },
    localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Intl, Date, Math, JSON, String, Number, Object, Array, Set, Map, console,
    fetch: async () => ({ headers: { get: () => null } }), location: { pathname: '/' },
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    escape, unescape, encodeURIComponent, decodeURIComponent, setTimeout, navigator: {},
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('../comum.js', import.meta.url), 'utf8') +
    '\n;globalThis.__t={esc,precoM,horaFuso:typeof horaFuso=="function"?horaFuso:null,definirFuso,nomeRest,chave,BASE,filaSemRepetir:typeof filaSemRepetir=="function"?filaSemRepetir:null,cardapioExemplo:typeof cardapioExemplo=="function"?cardapioExemplo:null,modoDoSite:typeof modoDoSite=="function"?modoDoSite:null,aplicarRestaurante:typeof aplicarRestaurante=="function"?aplicarRestaurante:null,diaSemana,get HOJE(){return HOJE},get FUSO(){return FUSO}};', ctx);
  return ctx.__t;
}

test('fuso válido é usado; inválido ou vazio cai no padrão', () => {
  const c = carregar();
  assert.equal(c.definirFuso({ fuso: 'America/Manaus' }), 'America/Manaus');
  assert.equal(c.FUSO, 'America/Manaus');
  assert.equal(c.definirFuso({ fuso: 'Lua/Marte' }), 'America/Sao_Paulo');
  assert.equal(c.definirFuso({}), 'America/Sao_Paulo');
});

test('nome do restaurante: aparado, padrão e limite de 60', () => {
  const c = carregar();
  assert.equal(c.nomeRest({ nome: '  Cozinha da Vila ' }), 'Cozinha da Vila');
  assert.equal(c.nomeRest({}), 'Lotuzz');
  assert.equal(c.nomeRest({ nome: '   ' }), 'Lotuzz');
  assert.equal(c.nomeRest({ nome: 'x'.repeat(80) }).length, 60);
});

test('chaves do aparelho usam o prefixo lotuzz_', () => {
  assert.equal(carregar().chave('tema'), 'lotuzz_tema');
});

test('configuração padrão é neutra (sem contatos de ninguém)', () => {
  const { BASE } = carregar();
  assert.equal(BASE.w, '');
  assert.equal(BASE.pix, '');
  assert.equal(BASE.nome, '');
  assert.equal(BASE.fuso, 'America/Sao_Paulo');
});

test('fila de impressão não repete pedido já na fila nem já impresso', () => {
  const { filaSemRepetir } = carregar();
  assert.equal(typeof filaSemRepetir, 'function');
  const fila = [];
  assert.equal(filaSemRepetir(fila, new Set(), 7), true);
  assert.deepEqual([...fila], [7]);
  assert.equal(filaSemRepetir(fila, new Set(), 7), false);
  assert.equal(filaSemRepetir(fila, new Set([8]), 8), false);
  assert.deepEqual([...fila], [7]);
});

test('cardápio de exemplo da prévia tem carnes ligadas em todos os dias', () => {
  const c = carregar();
  assert.equal(typeof c.cardapioExemplo, 'function');
  const D = c.cardapioExemplo(JSON.parse(JSON.stringify(c.BASE)));
  for (let d = 0; d <= 6; d++) {
    assert.ok(D.sem[d].carnes.filter((x) => x.on).length >= 3, 'dia ' + d);
    assert.ok(D.sem[d].acomp.length >= 3, 'acompanhamentos no dia ' + d);
  }
  assert.equal(c.BASE.sem[1].carnes.length, 0, 'não pode alterar o BASE');
});

test('modo do site: prévia só sem configuração; configurado sem biblioteca é erro, nunca prévia', () => {
  const { modoDoSite } = carregar();
  assert.equal(typeof modoDoSite, 'function');
  assert.equal(modoDoSite(false, true), 'previa');
  assert.equal(modoDoSite(false, false), 'previa');
  assert.equal(modoDoSite(true, false), 'erro');
  assert.equal(modoDoSite(true, true), 'banco');
});

test('aplicar o restaurante define o fuso e recalcula o dia de hoje nesse fuso', () => {
  const c = carregar();
  assert.equal(typeof c.aplicarRestaurante, 'function');
  assert.equal(c.aplicarRestaurante({ fuso: 'Pacific/Kiritimati' }), 'Pacific/Kiritimati');
  assert.equal(c.HOJE, c.diaSemana());
  const kiri = c.HOJE;
  c.aplicarRestaurante({ fuso: 'Pacific/Pago_Pago' });   // 25 h de diferença: sempre outro dia da semana
  assert.notEqual(c.HOJE, kiri);
});

test('esc protege os 5 caracteres especiais do HTML', () => {
  const c = carregar();
  assert.equal(c.esc(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
  assert.equal(c.esc(null), '');
  assert.equal(c.esc(42), '42');
});

test('preço da marmita: tamanho, segunda carne e adicionais', () => {
  const c = carregar(), D = { P: 15, G: 20, ad: 5 };
  assert.equal(c.precoM(D, { tam: '', carnes: [], adic: [] }), 0);
  assert.equal(c.precoM(D, { tam: 'P', carnes: ['Frango'], adic: [] }), 15);
  assert.equal(c.precoM(D, { tam: 'G', carnes: ['Frango', 'Bife'], adic: ['Ovo'] }), 30);
});

test('hora dos pedidos sai no fuso do restaurante, não no do aparelho', () => {
  const c = carregar();
  c.definirFuso({ fuso: 'America/Sao_Paulo' });
  assert.equal(c.horaFuso('2026-12-13T12:05:00Z'), '09:05');
  c.definirFuso({ fuso: 'America/Manaus' });
  assert.equal(c.horaFuso('2026-12-13T12:05:00Z'), '08:05');
});

test('cardápio de exemplo traz as fotos dos pratos', () => {
  const c = carregar(), D = c.cardapioExemplo(JSON.parse(JSON.stringify(c.BASE)));
  const fotos = D.sem[1].carnes.map((x) => x.f);
  assert.deepEqual(fotos, ['fotos-exemplo/frango-grelhado.webp', 'fotos-exemplo/bife-acebolado.webp', 'fotos-exemplo/peixe-assado.webp', 'fotos-exemplo/strogonoff-de-frango.webp']);
});
