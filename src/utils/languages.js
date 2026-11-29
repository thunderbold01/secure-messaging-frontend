export const DEFAULT_LANGUAGE = 'pt';
export const DEFAULT_REGION = 'MZ';

const LANGUAGE_NAMES = {
  aa: 'Afar', ab: 'Abcázio', ae: 'Avéstico', af: 'Afrikaans', ak: 'Akan', am: 'Amárico', an: 'Aragonês', ar: 'Árabe',
  as: 'Assamês', av: 'Avar', ay: 'Aimaré', az: 'Azerbaijano', ba: 'Bashkir', be: 'Bielorrusso', bg: 'Búlgaro',
  bh: 'Bihari', bi: 'Bislama', bm: 'Bambara', bn: 'Bengali', bo: 'Tibetano', br: 'Bretão', bs: 'Bósnio',
  ca: 'Catalão', ce: 'Checheno', ch: 'Chamorro', co: 'Corso', cr: 'Cree', cs: 'Checo', cu: 'Eslavo eclesiástico',
  cv: 'Chuvash', cy: 'Galês', da: 'Dinamarquês', de: 'Alemão', dv: 'Divehi', dz: 'Dzongkha', ee: 'Ewe',
  el: 'Grego', en: 'Inglês', eo: 'Esperanto', es: 'Espanhol', et: 'Estónio', eu: 'Basco', fa: 'Persa',
  ff: 'Fula', fi: 'Finlandês', fj: 'Fijiano', fo: 'Faroês', fr: 'Francês', fy: 'Frísico ocidental',
  ga: 'Irlandês', gd: 'Gaélico escocês', gl: 'Galego', gn: 'Guarani', gu: 'Gujarati', gv: 'Manx',
  ha: 'Hauçá', he: 'Hebraico', hi: 'Hindi', ho: 'Hiri Motu', hr: 'Croata', ht: 'Haitiano', hu: 'Húngaro',
  hy: 'Arménio', hz: 'Herero', ia: 'Interlíngua', id: 'Indonésio', ie: 'Interlingue', ig: 'Igbo',
  ii: 'Nuosu', ik: 'Inupiaque', io: 'Ido', is: 'Islandês', it: 'Italiano', iu: 'Inuktitut',
  ja: 'Japonês', jv: 'Javanês', ka: 'Georgiano', kg: 'Kongo', ki: 'Quicuia', kj: 'Kuanyama',
  kk: 'Cazaque', kl: 'Groenlandês', km: 'Khmer', kn: 'Canarês', ko: 'Coreano', kr: 'Kanuri',
  ks: 'Caxemira', ku: 'Curdo', kv: 'Komi', kw: 'Córnico', ky: 'Quirguiz', la: 'Latim', lb: 'Luxemburguês',
  lg: 'Ganda', li: 'Limburguês', ln: 'Lingala', lo: 'Laosiano', lt: 'Lituano', lu: 'Luba-Catanga', lv: 'Letão',
  mg: 'Malgaxe', mh: 'Marshallês', mi: 'Maori', mk: 'Macedónio', ml: 'Malaiala', mn: 'Mongol',
  mr: 'Marata', ms: 'Malaio', mt: 'Maltês', my: 'Birmanês', na: 'Nauruano', nb: 'Norueguês Bokmål',
  nd: 'Ndebele do norte', ne: 'Nepali', ng: 'Ndonga', nl: 'Neerlandês', nn: 'Norueguês Nynorsk',
  no: 'Norueguês', nr: 'Ndebele do sul', nv: 'Navajo', ny: 'Chichewa', oc: 'Occitano', oj: 'Ojibwa',
  om: 'Oromo', or: 'Oriá', os: 'Osseta', pa: 'Panjabi', pi: 'Páli', pl: 'Polaco', ps: 'Pashto',
  pt: 'Português', qu: 'Quíchua', rm: 'Romanche', rn: 'Rundi', ro: 'Romeno', ru: 'Russo', rw: 'Kinyarwanda',
  sa: 'Sânscrito', sc: 'Sardo', sd: 'Sindi', se: 'Sami do norte', sg: 'Sango', si: 'Cingalês',
  sk: 'Eslovaco', sl: 'Esloveno', sm: 'Samoano', sn: 'Shona', so: 'Somali', sq: 'Albanês',
  sr: 'Sérvio', ss: 'Swati', st: 'Sesotho', su: 'Sundanês', sv: 'Sueco', sw: 'Suaíli',
  ta: 'Tâmil', te: 'Telugu', tg: 'Tajique', th: 'Tailandês', ti: 'Tigrinya', tk: 'Turcomeno',
  tl: 'Tagalo', tn: 'Setswana', to: 'Tonga', tr: 'Turco', ts: 'Tsonga', tt: 'Tártaro', tw: 'Twi',
  ty: 'Taitiano', ug: 'Uigur', uk: 'Ucraniano', ur: 'Urdu', uz: 'Uzbeque', ve: 'Venda', vi: 'Vietnamita',
  vo: 'Volapuque', wa: 'Valão', wo: 'Wolof', xh: 'Xhosa', yi: 'Iídiche', yo: 'Ioruba', za: 'Zhuang',
  zh: 'Chinês', zu: 'Zulu',
};

export const LANGUAGE_OPTIONS = Object.entries(LANGUAGE_NAMES)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label, 'pt'));

const REGION_NAMES = {
  MZ: 'Moçambique', AO: 'Angola', CV: 'Cabo Verde', GW: 'Guiné-Bissau', ST: 'São Tomé e Príncipe',
  ZA: 'África do Sul', ZW: 'Zimbabwe', ZM: 'Zâmbia', MW: 'Malawi', TZ: 'Tanzânia', KE: 'Quénia',
  UG: 'Uganda', RW: 'Ruanda', BI: 'Burundi', CD: 'República Democrática do Congo', CG: 'Congo',
  GA: 'Gabão', GQ: 'Guiné Equatorial', CM: 'Camarões', NG: 'Nigéria', GH: 'Gana', SN: 'Senegal',
  ML: 'Mali', NE: 'Níger', TD: 'Chade', SD: 'Sudão', SS: 'Sudão do Sul', ET: 'Etiópia', SO: 'Somália',
  EG: 'Egipto', MA: 'Marrocos', DZ: 'Argélia', TN: 'Tunísia', LY: 'Líbia', EH: 'Saara Ocidental',
  MR: 'Mauritânia', GM: 'Gâmbia', GN: 'Guiné', SL: 'Serra Leoa', LR: 'Libéria', CI: 'Costa do Marfim',
  BF: 'Burkina Faso', BJ: 'Benim', TG: 'Togo', NA: 'Namíbia', BW: 'Botswana', LS: 'Lesoto', SZ: 'Essuatíni',
  KM: 'Comores', SC: 'Seicheles', MU: 'Maurícia', MG: 'Madagáscar', ER: 'Eritreia', DJ: 'Djibuti',
  PT: 'Portugal', ES: 'Espanha', FR: 'França', DE: 'Alemanha', IT: 'Itália', BE: 'Bélgica',
  NL: 'Países Baixos', LU: 'Luxemburgo', CH: 'Suíça', AT: 'Áustria', PL: 'Polónia', CZ: 'Chéquia',
  SK: 'Eslováquia', HU: 'Hungria', RO: 'Roménia', BG: 'Bulgária', GR: 'Grécia', HR: 'Croácia',
  SI: 'Eslovénia', BA: 'Bósnia e Herzegovina', RS: 'Sérvia', ME: 'Montenegro', MK: 'Macedónia do Norte',
  AL: 'Albânia', XK: 'Kosovo', MD: 'Moldávia', UA: 'Ucrânia', BY: 'Bielorrússia', RU: 'Rússia',
  SE: 'Suécia', NO: 'Noruega', DK: 'Dinamarca', FI: 'Finlândia', IS: 'Islândia', IE: 'Irlanda',
  GB: 'Reino Unido', US: 'Estados Unidos', CA: 'Canadá', MX: 'México', BR: 'Brasil', AR: 'Argentina',
  CL: 'Chile', CO: 'Colômbia', PE: 'Peru', VE: 'Venezuela', EC: 'Equador', UY: 'Uruguai', PY: 'Paraguai',
  BO: 'Bolívia', CR: 'Costa Rica', PA: 'Panamá', GT: 'Guatemala', CU: 'Cuba', DO: 'República Dominicana',
  CN: 'China', JP: 'Japão', KR: 'Coreia do Sul', IN: 'Índia', PK: 'Paquistão', BD: 'Bangladesh',
  ID: 'Indonésia', MY: 'Malásia', SG: 'Singapura', TH: 'Tailândia', VN: 'Vietname', PH: 'Filipinas',
  SA: 'Arábia Saudita', AE: 'Emirados Árabes Unidos', QA: 'Qatar', KW: 'Kuwait', OM: 'Omã', TR: 'Turquia',
  IR: 'Irão', IQ: 'Iraque', IL: 'Israel', JO: 'Jordânia', LB: 'Líbano', SY: 'Síria', YE: 'Iémen',
  AU: 'Austrália', NZ: 'Nova Zelândia', FJ: 'Fiji', PG: 'Papua-Nova Guiné',
};

export const REGION_OPTIONS = Object.entries(REGION_NAMES)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => {
    if (a.value === DEFAULT_REGION) return -1;
    if (b.value === DEFAULT_REGION) return 1;
    return a.label.localeCompare(b.label, 'pt');
  });
