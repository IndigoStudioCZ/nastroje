// Počítadlo slov: rozhraní nástroje. Počítání je v core/pocitadlo-slov/logic.js,
// texty v core/pocitadlo-slov/texts.json (cs, en, vi). Text se nikam neukládá ani nevkládá
// do adresy (bývá dlouhý a soukromý), nástroj nemá volby, a tak ani paměť a deep link.
import { root, nf, val, out, row, panel, result, updateOnInput, texts, locale } from '../kit.js';
import { count } from '../core/pocitadlo-slov/logic.js';

export default async function wordCounter() {
  const t = await texts('pocitadlo-slov');

  root.innerHTML = panel(
    `<label class="field"><span>${t('text')}</span><textarea id="text" placeholder="${t('placeholder')}"></textarea></label>${result()}`,
  );

  updateOnInput(() => {
    const { words, characters, charactersNoSpaces, sentences, readingMinutes } = count(val('text'));
    out(
      t.plural('words', words),
      row(t('characters'), nf.format(characters)) +
        row(t('charactersNoSpaces'), nf.format(charactersNoSpaces)) +
        row(t('sentences'), nf.format(sentences)) +
        row(t('reading'), t('minutes', { n: nf.format(readingMinutes) })),
    );
  });
}
