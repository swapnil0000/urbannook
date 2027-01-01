import { describe, it, expect } from 'vitest';
import { searchItems } from '../productSearch';
import { expandQuery, editWithin, typoBudget, norm } from '../searchQuery';

// Cards shaped like toItems() output, using real catalogue wording.
const card = (productName, variantName, category, subCategory, series) => ({
  key: `${productName}-${variantName}`,
  p: { productName, productCategory: category, productSubCategory: subCategory, variantDetails: [{ variantName, series }] },
  group: productName,
});

const ZORO = card('Anime Wooden Katana', 'Zoro Shusui Wooden Katana', 'Anime', 'katana', 'One Piece');
const ZENITSU = card('Anime Wooden Katana', 'Zenitsu Wooden Katana', 'Anime', 'katana', 'Demon Slayer');
const TANJIRO = card('Anime LED Katana Collection', 'Tanjiro LED (Red) Katana', 'Anime', 'LedKatana', 'Demon Slayer');
const NARUTO_FIGURE = card('Anime Action Figures & Statues', 'Naruto Uzumaki Action Figure with Scroll of Seals', 'Anime', 'Figures', 'Naruto');
const SASUKE = card('Anime Wooden Katana', 'Sasuke Kusanagi Wooden Katana', 'Anime', 'katana', 'Naruto');
const JINWOO = card('Anime Wooden Katana', 'Sung Jinwoo Knight Killer Dagger', 'Anime', 'katana');
const PEN = card('Puffer Jacket Pen Stand', 'Red Suit Pen Stand', 'Decor', 'Desk Decors');
const CALIPER = card('Brake Caliper Lamp', 'BMW-Inspired Brake Caliper Lamp', 'Lamp', 'Desk Lamps');
// Devil May Cry and Ghost of Tsushima share ONE series bucket in series.js,
// so these two guard against a franchise term leaking across that bucket.
const VERGIL = card('Anime Wooden Katana', 'Vergil Yamato Wooden Katana', 'Anime', 'katana', 'Video Game Swords');
const JIN = card('Anime Wooden Katana', 'Jin Sakai Wooden Katana', 'Anime', 'katana', 'Video Game Swords');
const VORONOI = card('Voronoi Pencil & Pen Holder', 'Voronoi Pencil & Pen Holder \u2013 Beige', 'Decor', 'Desk Decors');
const WAND = card('Harry Potter Inspired Magic Wand Replica', 'Lord Voldemort Magic Wand Replica \u2013 Ivory White', 'Superheroes', 'Wand');

const ALL = [ZORO, ZENITSU, TANJIRO, NARUTO_FIGURE, SASUKE, JINWOO, PEN, CALIPER, VERGIL, JIN, VORONOI, WAND];
const names = (result) => result.items.map((i) => i.p.variantDetails[0].variantName);

describe('searchItems - what worked before must keep working', () => {
  it('finds a variant by its own name', () => {
    expect(names(searchItems(ALL, 'shusui'))).toEqual(['Zoro Shusui Wooden Katana']);
  });

  it('matches every typed word, not any of them', () => {
    expect(names(searchItems(ALL, 'zenitsu katana'))).toEqual(['Zenitsu Wooden Katana']);
    expect(searchItems(ALL, 'zenitsu lamp').items).toEqual([]);
  });

  it('ranks a card whose own name has the words above a category-only match', () => {
    const [first] = names(searchItems(ALL, 'tanjiro'));
    expect(first).toBe('Tanjiro LED (Red) Katana');
  });

  it('returns nothing for an empty term', () => {
    expect(searchItems(ALL, '   ')).toEqual({ items: [], correction: null });
  });

  it('still finds led katana typed as one word', () => {
    expect(names(searchItems(ALL, 'ledkatana'))).toContain('Tanjiro LED (Red) Katana');
  });

  it('does not claim "no match" for wording the catalogue really has', () => {
    // "ledkatana" IS the sub-category, so there is nothing to report even
    // though the rewrite fired.
    expect(searchItems(ALL, 'ledkatana').correction).toBeNull();
  });
});

describe('searchItems - series', () => {
  it('finds Demon Slayer characters without naming them in the query', () => {
    const found = names(searchItems(ALL, 'demon slayer'));
    expect(found).toContain('Zenitsu Wooden Katana');
    expect(found).toContain('Tanjiro LED (Red) Katana');
    expect(found).not.toContain('Red Suit Pen Stand');
  });

  it('adds series matches to a query that already has direct hits', () => {
    const found = names(searchItems(ALL, 'naruto'));
    expect(found[0]).toBe('Naruto Uzumaki Action Figure with Scroll of Seals'); // exact first
    expect(found).toContain('Sasuke Kusanagi Wooden Katana'); // same series
  });

  it('does not report a correction for a series match', () => {
    expect(searchItems(ALL, 'demon slayer').correction).toBeNull();
  });
});

describe('searchItems - aliases', () => {
  it('maps a name shoppers use to the one in the catalogue', () => {
    expect(names(searchItems(ALL, 'roronoa'))).toContain('Zoro Shusui Wooden Katana');
  });

  it('treats sword as katana without losing sword itself', () => {
    expect(names(searchItems(ALL, 'zoro sword'))).toContain('Zoro Shusui Wooden Katana');
  });

  it('rewrites a phrase to catalogue wording', () => {
    expect(names(searchItems(ALL, 'solo leveling'))).toEqual(['Sung Jinwoo Knight Killer Dagger']);
    expect(names(searchItems(ALL, 'penstand'))).toContain('Red Suit Pen Stand');
  });

  it('reports what it searched for when the typed words found nothing', () => {
    expect(searchItems(ALL, 'solo leveling').correction).toBe('sung jinwoo');
  });

  it('accepts half of a phrase when it is unambiguous', () => {
    expect(names(searchItems(ALL, 'solo'))).toEqual(['Sung Jinwoo Knight Killer Dagger']);
  });

  it('never "corrects" a word the shopper spelled right', () => {
    // "zoro" is a real catalogue word and "zorro" is an alias key one letter
    // away - the correction must not spell the shopper's own word back wrong.
    const result = searchItems(ALL, 'zoro katna');
    expect(result.correction).toBe('zoro katana');
    expect(names(result)).toEqual(['Zoro Shusui Wooden Katana']);
  });

  it('repairs a misspelled nickname and still applies the rewrite', () => {
    const result = searchItems(ALL, 'solo levling');
    expect(names(result)).toEqual(['Sung Jinwoo Knight Killer Dagger']);
    expect(result.correction).toBe('sung jinwoo');
  });
});

describe('searchItems - typos', () => {
  it('forgives one wrong letter', () => {
    expect(names(searchItems(ALL, 'narutp'))).toContain('Naruto Uzumaki Action Figure with Scroll of Seals');
    expect(names(searchItems(ALL, 'zenitsy'))).toContain('Zenitsu Wooden Katana');
  });

  it('says which spelling it used', () => {
    expect(searchItems(ALL, 'narutp').correction).toBe('naruto');
  });

  it('does not guess for a short word', () => {
    expect(typoBudget('led')).toBe(0);
    expect(searchItems(ALL, 'xyz')).toEqual({ items: [], correction: null });
  });

  it('leaves a correct spelling alone - no correction, no dilution', () => {
    const exact = searchItems(ALL, 'zenitsu');
    expect(exact.correction).toBeNull();
    expect(names(exact)).toEqual(['Zenitsu Wooden Katana']);
  });

  it('still gives up when nothing is close', () => {
    expect(searchItems(ALL, 'refrigerator')).toEqual({ items: [], correction: null });
  });
});

describe('searchItems - one franchise never leaks into another', () => {
  // series.js keeps Devil May Cry and Ghost of Tsushima in one bucket
  // ('video-game-swords'). Franchise terms match every card in a bucket, so
  // these game titles must be rewrites to a character, never franchise terms.
  it('keeps Ghost of Tsushima to Jin Sakai', () => {
    expect(names(searchItems(ALL, 'ghost of tsushima'))).toEqual(['Jin Sakai Wooden Katana']);
  });

  it('keeps Devil May Cry to Vergil', () => {
    expect(names(searchItems(ALL, 'devil may cry'))).toEqual(['Vergil Yamato Wooden Katana']);
    expect(names(searchItems(ALL, 'dmc'))).toEqual(['Vergil Yamato Wooden Katana']);
  });

  it('a franchise name still returns its whole series', () => {
    expect(names(searchItems(ALL, 'demon slayer')).length).toBeGreaterThan(1);
  });
});

describe('searchItems - the shopper is told what was searched', () => {
  it('reports a correction even when the typed word is a real word', () => {
    // "poster" is a word we do not sell; it is one letter from "potter"
    const result = searchItems(ALL, 'poster');
    expect(result.correction).toBe('potter');
    expect(names(result)).toEqual(['Lord Voldemort Magic Wand Replica \u2013 Ivory White']);
  });

  it('does not hide the pencil holder behind a pen-stand rewrite', () => {
    const found = names(searchItems(ALL, 'pencil stand'));
    expect(found).toContain('Voronoi Pencil & Pen Holder \u2013 Beige');
    expect(found).toContain('Red Suit Pen Stand');
  });
});

describe('searchItems - part of a word', () => {
  it('matches the start of a word', () => {
    expect(names(searchItems(ALL, 'zen'))).toEqual(['Zenitsu Wooden Katana']);
    expect(names(searchItems(ALL, 'ze'))).toEqual(['Zenitsu Wooden Katana']);
  });

  it('does not match inside a word', () => {
    // "ze" used to find the lamp, through the "Size:" in its variant name
    const SIZED = card('Marlboro Cigarette Floor Lamp', 'Size: Small (66 cm) \u00b7 Color: Pink', 'Lamp', 'Floor Lamps');
    expect(names(searchItems([...ALL, SIZED], 'ze'))).not.toContain('Size: Small (66 cm) \u00b7 Color: Pink');
    // and "goku" must not find Rengoku
    const RENGOKU = card('Anime Wooden Katana', 'Rengoku Wooden Katana', 'Anime', 'katana');
    const GOKU = card('Anime Action Figures & Statues', 'Dragon Ball Z Super Saiyan Goku Figure', 'Anime', 'Figures');
    expect(names(searchItems([...ALL, RENGOKU, GOKU], 'goku'))).toEqual(['Dragon Ball Z Super Saiyan Goku Figure']);
  });

  it('answers to the start of an alias too, not only of a product name', () => {
    // "zen" works because Zenitsu is really on a card; "sol" has to work the
    // same way even though "solo" only exists as an alias.
    expect(names(searchItems(ALL, 'sol'))).toEqual(['Sung Jinwoo Knight Killer Dagger']);
  });
});

describe('searchQuery helpers', () => {
  it('normalises punctuation and case', () => {
    expect(norm('Zoro’s Enma (Purple)!')).toBe('zoro s enma purple');
  });

  it('expands a query and reports whether it was rewritten', () => {
    expect(expandQuery('zoro katana').rewritten).toBe(false);
    expect(expandQuery('solo leveling')).toMatchObject({ words: ['sung', 'jinwoo'], rewritten: true });
  });

  it('measures edit distance within a budget', () => {
    expect(editWithin('naruto', 'narutp', 1)).toBe(true);
    expect(editWithin('naruto', 'sasuke', 1)).toBe(false);
    expect(editWithin('katana', 'katana', 0)).toBe(true);
  });
});
