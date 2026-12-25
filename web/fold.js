/** A name as it's searched for: small letters without accents or punctuation. */
const LETTERS = {ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ħ: 'h', ə: 'a'};
export const fold = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ßæœøłđðþıħə]/g, c => LETTERS[c]).replace(/['’ʻ`ʼ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
