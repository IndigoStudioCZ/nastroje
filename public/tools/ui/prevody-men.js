// Převody měn: rozhraní nástroje. Výpočet a stáří kurzů jsou v core/prevody-men/logic.js,
// kurzy ECB dodává Worker (/api/kurzy), texty a názvy měn jsou v core/prevody-men/texts.json.
import { root, nf, num, val, out, field, panel, result, updateOnInput, escapeHtml, today, storage, toolState, memoryNote, texts, locale } from '../kit.js';
import { CURRENCIES, convert, isStale, MAX_AGE_DAYS } from '../core/prevody-men/logic.js';

const RATES_KEY = 'nastroje:kurzy';
const ECB_SOURCE = 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html';

// Kurzy ze sítě; bez připojení poslední uložené i s datem (referenční data s viditelnou platností).
async function loadRates() {
  try {
    const response = await fetch('/api/kurzy');
    if (!response.ok) throw Error(response.status);
    const data = await response.json();
    storage.set(RATES_KEY, data);
    return { data, offline: false };
  } catch {
    return { data: storage.get(RATES_KEY), offline: true };
  }
}

export default async function currencies() {
  const [{ state, save }, t] = await Promise.all([toolState('prevody-men'), texts('prevody-men')]);
  const currencySelect = (id, label) => `<label class="field"><span>${label}</span><select id="${id}"></select></label>`;

  root.innerHTML = panel(
    `<div class="grid three">${field('amount', t('amount'), state.amount)}${currencySelect('from', t('from'))}${currencySelect('to', t('to'))}</div>` +
    `${result()}<p id="rate-note" class="hint">${t('loading')}</p>`,
  );
  const note = document.querySelector('#rate-note');

  const { data, offline } = await loadRates();
  if (!data?.rates) {
    note.textContent = t('failed');
    out(t('unavailable'));
    return;
  }
  const { date, rates } = data;

  // nabízí se jen měny, pro které ECB kurz vydala
  const offered = CURRENCIES.filter(code => rates[code]);
  const options = offered.map(code => `<option value="${code}">${code} · ${t(`currency.${code}`)}</option>`).join('');
  for (const id of ['from', 'to']) document.querySelector(`#${id}`).innerHTML = options;
  document.querySelector('#from').value = offered.includes(state.from) ? state.from : 'CZK';
  document.querySelector('#to').value = offered.includes(state.to) ? state.to : 'EUR';

  const when = escapeHtml(new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`)));
  const stale = isStale({ date, today: today() }) ? ` ${t('stale', { days: MAX_AGE_DAYS })}` : '';
  note.innerHTML = `${t(offline ? 'rateDateOffline' : 'rateDate', { date: when })}${stale} ${t('differs')} <a href="${ECB_SOURCE}">${t('source')}</a>.`;

  const update = () => {
    state.amount = num('amount');
    state.from = val('from');
    state.to = val('to');
    const converted = convert({ ...state, rates });
    out(converted ? `${nf.format(converted.value)} ${state.to}` : t('unavailable'));
    save(state);
  };
  updateOnInput(update);
  memoryNote('nastroje:prevody-men', RATES_KEY);
}
