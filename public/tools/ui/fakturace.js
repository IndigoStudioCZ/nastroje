// Fakturace: rozhraní nástroje. Součty a splatnost jsou v core/fakturace/logic.js, sazby DPH
// v data/cz-dph.json, texty v core/fakturace/texts.json (cs, en, vi).
// Číselné vstupy (cena, počet, DPH) jdou přes toolState: pamatují se a nesou v adrese.
// Textové údaje (dodavatel, účet…) si zařízení pamatuje zvlášť a do adresy nejdou;
// data vystavení a splatnosti se neukládají, vždy dnes a dnes + 14 dní.
import { root, money, num, val, out, row, field, select, panel, result, updateOnInput, escapeHtml, today, storage, loadJson, toolState, memoryNote, texts } from '../kit.js';
import { invoiceTotals, addDays } from '../core/fakturace/logic.js';

const DETAILS_KEY = 'nastroje:fakturace:udaje';
const TEXT_FIELDS = ['number', 'supplier', 'customer', 'ico', 'item', 'account', 'symbol'];

export default async function invoice() {
  const [{ state, save }, rates, t] = await Promise.all([
    toolState('fakturace'),
    loadJson('/tools/data/cz-dph.json'),
    texts('fakturace'),
  ]);
  const saved = storage.get(DETAILS_KEY) || {};
  const details = Object.fromEntries(TEXT_FIELDS.map(key => [key, typeof saved[key] === 'string' ? saved[key] : '']));
  if (typeof saved.item !== 'string') details.item = t('defaultItem');
  const issued = today();
  const vatOptions = [[0, t('noVat')], ...rates.rates.filter(rate => rate.value !== 0).map(rate => [rate.value, rate.label])];
  if (!vatOptions.some(([value]) => value === state.vatRate)) state.vatRate = 0;
  const text = key => field(key, t(key), escapeHtml(details[key]), 'text');

  root.innerHTML = panel(
    `<div class="grid three">${text('number')}` +
    `${field('issued', t('issued'), issued, 'date')}` +
    `${field('due', t('due'), addDays(issued, 14), 'date')}` +
    `${field('price', t('price'), state.price)}` +
    `${field('quantity', t('quantity'), state.quantity)}` +
    `${select('vat', t('vat'), vatOptions)}</div>` +
    `<div class="grid" style="margin-top:1rem">${text('supplier')}${text('customer')}${text('ico')}${text('item')}${text('account')}${text('symbol')}</div>` +
    `${result()}<div class="actions"><button id="print" class="button">${t('print')}</button></div>`,
  ) + `<article id="invoice-print" class="invoice-print"></article><p class="note no-print">${t('note')}</p>`;
  document.querySelector('#vat').value = String(state.vatRate);

  const update = () => {
    state.price = num('price');
    state.quantity = num('quantity');
    state.vatRate = num('vat');
    const { base, vat, total } = invoiceTotals(state);
    out(money(total), row(t('base'), money(base)) + row(t('vatAmount'), money(vat)));
    const v = id => escapeHtml(val(id));
    document.querySelector('#invoice-print').innerHTML =
      `<h1>${t('docTitle', { number: v('number') })}</h1>` +
      `<p>${t('docDates', { issued: v('issued'), due: v('due') })}</p>` +
      `<p><b>${t('docSupplier')}</b><br>${v('supplier')}<br>${t('docIco', { ico: v('ico') })}</p>` +
      `<p><b>${t('docCustomer')}</b><br>${v('customer')}</p>` +
      `<table><thead><tr><th>${t('colItem')}</th><th>${t('colQuantity')}</th><th>${t('colPrice')}</th><th>${t('colVat')}</th><th>${t('colTotal')}</th></tr></thead>` +
      `<tbody><tr><td>${v('item')}</td><td>${state.quantity}</td><td>${money(state.price)}</td><td>${t('vatPercent', { rate: state.vatRate })}</td><td>${money(total)}</td></tr></tbody></table>` +
      `<p class="total"><b>${t('docDue', { amount: money(total) })}</b></p>` +
      `<p>${t('docAccount', { account: v('account') })}<br>${t('docSymbol', { symbol: v('symbol') })}</p>`;
    save(state);
  };

  // textové údaje se uloží až po psaní uživatele; položka ve výchozím znění se neukládá,
  // aby se v jiném jazyce stránky ukázala přeložená
  root.addEventListener('input', event => {
    if (!TEXT_FIELDS.includes(event.target.id)) return;
    const values = Object.fromEntries(TEXT_FIELDS.map(key => [key, val(key)]));
    if (values.item === t('defaultItem')) delete values.item;
    storage.set(DETAILS_KEY, values);
  });
  updateOnInput(update);
  document.querySelector('#print').addEventListener('click', () => window.print());
  memoryNote('nastroje:fakturace', DETAILS_KEY);
  // poznámka o paměti patří na obrazovku, ne na vytištěnou fakturu
  const hint = root.lastElementChild;
  if (hint?.classList.contains('hint')) hint.classList.add('no-print');
}
