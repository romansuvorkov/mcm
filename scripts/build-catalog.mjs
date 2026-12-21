import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { catalog } from '../catalog-data.js';
import { specifications, gradeProperties } from '../catalog-specifications.js';
import { factoryRanges } from '../catalog-factory-ranges.js';
import { catalogPath, metalTitles } from '../catalog-routes.js';
import { busbars, busbarPath, busbarTitle } from '../catalog-busbars.js';
import { busbarList, busbarName, busbarProduct } from './render-busbars.mjs';

const atlas = JSON.parse(await readFile('assets/atlas.json', 'utf8'));
const base = process.env.SITE_URL ? new URL(process.env.SITE_URL.replace(/\/?$/, '/')) : null;
if (base && !['https:', 'http:'].includes(base.protocol)) throw new Error('SITE_URL must be an HTTP(S) URL');
const urls = [''];
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const entries = metal => Object.entries(catalog[metal]).filter(([kind]) => kind !== 'intro');
const link = (prefix, path, title) => `<a href="${prefix + path}">${escape(title)}</a>`;
const image = (metal, kind, prefix, name) => {
  const { x, y, width, height, polygon } = atlas.sprites[metal + '-' + kind];
  const clip = 'clip-' + metal + '-' + kind;
  return `<div class="shop-art"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escape(name)}"><defs><clipPath id="${clip}"><polygon points="${polygon}"/></clipPath></defs><g clip-path="url(#${clip})"><image href="${prefix}assets/metal-atlas.png" x="${-x}" y="${-y}" width="${atlas.width}" height="${atlas.height}"/></g></svg></div>`;
};
const guidance = {
  sheet: 'Для подбора листа укажите толщину и габариты заготовки, требования к поверхности и состоянию материала. Если требуется раскрой, приложите размеры деталей.',
  wire: 'При заказе проволоки важны диаметр, состояние материала, назначение и форма поставки. Для сварочной проволоки необходимо указать требования к присадочному материалу.',
  rod: 'Для круглого прутка укажите диаметр, длину, требования к точности и способу изготовления. Для механической обработки согласуйте нужный припуск.',
  hex: 'Размер шестигранника задаётся расстоянием между противоположными параллельными гранями. Укажите размер под ключ, длину и требования к допускам.',
  tube: 'Для трубы необходимы наружный диаметр, толщина стенки, длина и назначение. Для полой заготовки можно дополнительно указать внутренний диаметр.',
  ingot: 'Для литейного сырья укажите марку сплава, требуемый химический состав, массу партии и предпочтительную массу одной чушки. Согласуйте требования к документам качества.',
};
function card(metal, kind, prefix) {
  const [name, grades, description] = catalog[metal][kind];
  return `<a class="shop-card" href="${prefix + catalogPath(metal, kind)}">${image(metal, kind, prefix, name)}<strong>${name} ↗</strong><small>${specifications[metal][kind].summary}</small><small>${grades}</small><p>${description}</p></a>`;
}
function factoryInformation(metal, kind) {
  const ranges = factoryRanges[metal]?.[kind];
  if (!ranges?.length) return '';
  return `<section class="shop-section"><h2>Размерный ряд по маркам сплавов</h2><p class="detail-note">Сочетание размеров, исполнение и минимальная партия согласуются при заказе.</p><table class="parameter-table factory-table"><thead><tr><th scope="col">Марка сплава</th><th scope="col">Размеры, исполнение</th></tr></thead><tbody>${ranges.map(({grade,size,process})=>`<tr><th scope="row">${escape(grade)}</th><td><strong>${escape(size)}</strong><small class="factory-process">${escape(process)}</small></td></tr>`).join('')}</tbody></table></section>`;
}
function productInformation(metal, kind, grades) {
  const spec = specifications[metal][kind];
  const rows = [...spec.rows, ['Нормативный документ', spec.standard]];
  return `<section class="shop-section"><h2>Сортамент и технические характеристики</h2><p class="range-note">Ориентировочные диапазоны для подбора. Доступность конкретного сочетания марки, размера и исполнения подтверждается при расчёте.</p><table class="parameter-table"><thead><tr><th scope="col">Характеристика</th><th scope="col">Размеры и исполнения</th></tr></thead><tbody>${rows.map(([key,value])=>`<tr><th scope="row">${escape(key)}</th><td>${escape(value)}</td></tr>`).join('')}</tbody></table><div class="size-examples"><h3>Примеры типоразмеров</h3><p>${escape(spec.examples)}</p></div></section>${factoryInformation(metal,kind)}<section class="shop-section"><h2>Марки и сплавы</h2><table class="parameter-table"><thead><tr><th scope="col">Марка</th><th scope="col">Особенности материала</th></tr></thead><tbody>${grades.split(', ').map(grade=>`<tr><th scope="row">${escape(grade)}</th><td>${escape(gradeProperties[grade] || 'Технические свойства и назначение уточняются по документации производителя.')}</td></tr>`).join('')}</tbody></table><p class="detail-note">Состояние материала, допуски, химический состав и механические свойства определяются нормативом и документами конкретной партии.</p></section>`;
}
async function page(path, title, description, crumbs, content, productData) {
  urls.push(path);
  const prefix = '../'.repeat(path.split('/').filter(Boolean).length);
  const canonical = base ? new URL(path, base).href : '';
  const breadcrumbData = base ? `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([url,name],i)=>({'@type':'ListItem',position:i+1,name,item:new URL(url,base).href}))})}</script>` : '';
  const productMarkup = productData ? `<script type="application/ld+json">${JSON.stringify(productData).replaceAll('<', '\\u003c')}</script>` : '';
  const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} | МЦМ</title><meta name="description" content="${escape(description)}">${canonical ? `<link rel="canonical" href="${escape(canonical)}">` : ''}<link rel="icon" href="${prefix}assets/favicon.svg"><link rel="stylesheet" href="${prefix}catalog.css">${breadcrumbData}${productMarkup}</head>
<body><header class="shop-header"><a class="shop-brand" href="${prefix}">МЦМ<span>.</span></a><nav class="shop-nav" aria-label="Разделы сайта">${link(prefix,'catalog/','Каталог')}${link(prefix,'','Главная')}</nav></header><main class="shop-main"><nav class="breadcrumbs" aria-label="Хлебные крошки">${crumbs.map(([url,name],i)=>i===crumbs.length-1 ? `<span aria-current="page">${escape(name)}</span>` : link(prefix,url,name)).join('<span aria-hidden="true">/</span>')}</nav>${content}</main><footer class="shop-footer"><span>Межрегиональный центр металлопроката</span><nav class="related-links" aria-label="Металлы">${Object.keys(catalog).map(m=>link(prefix,catalogPath(m),metalTitles[m])).join('')}</nav></footer></body></html>`;
  await mkdir(path, {recursive:true});
  await writeFile(path+'index.html',html,'utf8');
}
const homeCrumb = [['','Главная'],['catalog/','Каталог']];
await page('catalog/', 'Каталог цветного металлопроката', 'Латунь, бронза, медь и алюминий. Подбор проката и литейных сплавов по маркам, размерам и техническим требованиям.', homeCrumb, `<h1>Каталог цветного металлопроката</h1><p class="shop-intro">Листы, прутки, шестигранники, трубы, проволока и литейные чушки. Выберите материал и вид продукции для подбора марки и параметров поставки.</p><div class="shop-grid">${Object.keys(catalog).map(m=>`<a class="shop-card" href="../${catalogPath(m)}">${image(m,'wire','../',metalTitles[m])}<strong>${metalTitles[m]} ↗</strong><p>${catalog[m].intro}</p></a>`).join('')}</div>`);
for (const metal of Object.keys(catalog)) {
  const path = catalogPath(metal);
  const crumbs = [...homeCrumb,[path,metalTitles[metal]]];
  const busbarCard = metal === 'aluminum' ? `<a class="shop-card" href="../../${busbarPath}"><strong>${busbarTitle} ↗</strong><small>АД31Т · ГОСТ 15176-89</small><p>10 популярных типоразмеров электротехнических шин, масса и технические характеристики.</p></a>` : '';
  await page(path, metalTitles[metal], catalog[metal].intro + ' Сортамент, марки сплавов и размеры изделий.', crumbs, `<h1>${metalTitles[metal]}</h1><p class="shop-intro">${catalog[metal].intro}</p><h2>Виды продукции</h2><div class="shop-grid">${entries(metal).map(([kind])=>card(metal,kind,'../../')).join('')}${busbarCard}</div>`);
  for (const [kind,[name,grades,description]] of entries(metal)) {
    const path = catalogPath(metal,kind);
    const title = name + ' — марки, размеры и поставка';
    const spec = specifications[metal][kind];
    await page(path,title,`${name}: ${grades}. ${spec.summary}. Сортамент, технические характеристики, марки сплавов и применение.`,[...crumbs,[path,name]],`<div class="product-hero"><div><h1>${name}</h1><p class="shop-intro">${description}</p><div class="range-summary"><strong>${spec.summary}</strong><span>Ориентировочный сортамент</span></div><div class="grade-list">${grades.split(', ').map(g=>`<span>${g}</span>`).join('')}</div></div>${image(metal,kind,'../../../',name)}</div><article class="product-layout">${productInformation(metal,kind,grades)}<section class="shop-section"><h2>Как подобрать изделие</h2><p>${guidance[kind]}</p></section></article><section class="shop-section"><h2>Другая продукция раздела</h2><nav class="related-links">${entries(metal).filter(([k])=>k!==kind).map(([k,[n]])=>link('../../../',catalogPath(metal,k),n)).join('')}</nav></section>`);
  }
}
const busbarCrumbs = [...homeCrumb, [catalogPath('aluminum'), metalTitles.aluminum], [busbarPath, busbarTitle]];
await page(busbarPath, 'Алюминиевые шины АД31Т — типоразмеры, вес и цена', 'Алюминиевые электротехнические шины АД31Т по ГОСТ 15176-89. Популярные размеры, масса погонного метра и характеристики.', busbarCrumbs, busbarList('../../../'));
for (const product of busbars) {
  const name = busbarName(product);
  const title = `Шина алюминиевая АД31Т ${product.thickness}х${product.width} мм — купить, цена за метр и кг`;
  const description = `Купить алюминиевую электротехническую шину АД31Т ${product.size} мм. Вес погонного метра, допустимый ток, характеристики, ГОСТ, цена за кг и метр. Условия поставки и доставки.`;
  const productData = {'@context': 'https://schema.org', '@type': 'Product', name, description, material: 'АД31Т', sku: `ad31t-${product.thickness}x${product.width}`};
  if (product.pricePerKg != null) productData.offers = {'@type': 'Offer', price: product.pricePerKg, priceCurrency: 'RUB', ...(base ? {url: new URL(product.path, base).href} : {})};
  await page(product.path, title, description, [...busbarCrumbs, [product.path, `АД31Т ${product.size} мм`]], busbarProduct(product, '../../../../'), productData);
}
// Absolute canonical URLs and sitemap depend on the final deployment address.
if (base) {
  await writeFile('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(path=>'<url><loc>'+escape(new URL(path,base).href)+'</loc></url>').join('\n')+'\n</urlset>\n');
  await writeFile('robots.txt','User-agent: *\nAllow: /\nSitemap: '+new URL('sitemap.xml',base).href+'\n');
  let home = await readFile('index.html','utf8');
  home = home.replace(/\s*<link rel="canonical"[^>]*>/g,'');
  home = home.replace('</head>', '  <link rel="canonical" href="'+escape(base.href)+'">\n</head>');
  await writeFile('index.html',home);
}
console.log(`Generated ${urls.length-1} catalog pages. ${base ? 'Sitemap and canonical URLs generated.' : 'Set SITE_URL to generate production sitemap and canonical URLs.'}`);
