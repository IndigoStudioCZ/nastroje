// prevody-men: uživatelské rozhraní nástroje (výpočty postupně do core/prevody-men/logic.js)
import { root, nf, num, val, out, field, select, panel, result, updateOnInput, escapeHtml, today, storage, toolState, memoryNote } from '../kit.js';
import { convert, isStale, MAX_AGE_DAYS } from '../core/prevody-men/logic.js';

const RATES_KEY = 'nastroje:kurzy';

export default async function currencies() {
  const names={CZK:'Česká koruna',EUR:'Euro',USD:'Americký dolar',GBP:'Britská libra',PLN:'Polský zlotý',CHF:'Švýcarský frank',HUF:'Maďarský forint',JPY:'Japonský jen',SEK:'Švédská koruna',NOK:'Norská koruna',DKK:'Dánská koruna'};
  const { state, save } = await toolState('prevody-men');
  root.innerHTML=panel(`<div class="grid three">${field('amount','Částka',state.amount)}<label class="field"><span>Z měny</span><select id="from"></select></label><label class="field"><span>Na měnu</span><select id="to"></select></label></div>${result()}<p id="rate-note" class="hint">Načítám kurzy ECB…</p>`);
  // Kurzy ze sítě; bez připojení poslední uložené i s datem (referenční data s viditelnou platností).
  let data=null,offline=false;
  try {const response=await fetch('/api/kurzy');if(!response.ok)throw Error();data=await response.json();storage.set(RATES_KEY,data);}
  catch {data=storage.get(RATES_KEY);offline=true;}
  if (!data?.rates) {document.querySelector('#rate-note').textContent='Kurzy se nepodařilo načíst. Zkuste to později.';out('Nedostupné');return;}
  const {date,rates}=data;
  const options=Object.entries(names).filter(([code])=>rates[code]).map(([code,name])=>`<option value="${code}">${code} · ${name}</option>`).join('');
  document.querySelector('#from').innerHTML=options;document.querySelector('#to').innerHTML=options;
  document.querySelector('#from').value=rates[state.from]&&names[state.from]?state.from:'CZK';
  document.querySelector('#to').value=rates[state.to]&&names[state.to]?state.to:'EUR';
  const when=escapeHtml(new Intl.DateTimeFormat('cs-CZ',{dateStyle:'long'}).format(new Date(`${date}T12:00:00`)));
  const age=isStale({date,today:today()})?` Kurzy jsou starší než ${MAX_AGE_DAYS} dní.`:'';
  document.querySelector('#rate-note').innerHTML=`${offline?'Bez připojení: uložený referenční':'Referenční'} kurz ECB k ${when}.${age} Pro skutečnou směnu se může lišit. <a href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html">Zdroj kurzů</a>.`;
  const update=()=>{state.amount=num('amount');state.from=val('from');state.to=val('to');const result=convert({...state,rates});out(result?`${nf.format(result.value)} ${state.to}`:'Nedostupné');save(state);};
  updateOnInput(update);
  memoryNote('nastroje:prevody-men', RATES_KEY);
}
