import { alloy, busbars, busbarPath, mass, number, price, sources, tolerance } from '../catalog-busbars.js';

const designation = product => `АД31Т ${product.size} мм`;
const weight = (product, length = 1) => `${number(mass(product, length))} кг`;
const source = (key, label) => `<a href="${sources[key]}">${label}</a>`;
const standard = source('dimensions', 'ГОСТ 15176-89');
const unavailable = 'Уточняется';
const table = (rows, headings = ['Параметр', 'Значение']) => `<table class="parameter-table busbar-table"><thead><tr>${headings.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map(value => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const section = (title, body) => `<section class="shop-section"><h2>${title}</h2>${body}</section>`;
const sizes = (products, prefix) => table(products.map(p => [
  `<a href="${prefix}${p.path}">${designation(p)} ↗</a>`, `${p.section}`, weight(p), price(p, 1),
]), ['Типоразмер', 'Сечение, мм²', 'Масса 1 м', 'Цена за кг']);

export function busbarList(prefix) {
  return `<h1>Алюминиевые шины АД31Т</h1><p class="shop-intro">Прессованные электротехнические шины прямоугольного сечения. Выберите толщину и ширину, чтобы посмотреть характеристики, массу и условия заказа.</p>${section('Популярные типоразмеры', sizes(busbars, prefix))}<p class="detail-note">Масса и площадь сечения приведены по таблице 1 ${standard}. Наличие и стоимость уточняются при заказе.</p>`;
}

export function busbarName(p) {
  return `Шина алюминиевая электротехническая ${designation(p)}`;
}

export function busbarProduct(p, prefix) {
  const label = designation(p);
  const size = `${p.size} мм`;
  const lengthRange = `3000–${p.section <= 80 ? 6000 : p.section <= 150 ? 8000 : 10000} мм`;
  const lengthWeight = weight(p, p.length);
  const metersKg = `${number(1 / p.kgPerMeter)} м`;
  const metersTon = `${number(1000 / p.kgPerMeter, 2)} м`;
  const conductivity = `${number(1 / alloy.resistivity, 2)} МСм/м (не менее, расчёт при 20 °C)`;
  const fullSize = `${p.size}×${p.length * 1000}`;
  const current = value => value == null ? unavailable : `${value} А`;
  const priceRows = [['1 кг', price(p, 1)], ['1 погонный метр', price(p, p.kgPerMeter)], [`1 шина ${p.length} м`, price(p, mass(p, p.length))], ['1 тонна', price(p, 1000)]];
  const properties = [
    ['Плотность', `${number(alloy.density)} г/см³`], ['Удельное сопротивление при 20 °C', `≤ ${number(alloy.resistivity)} Ом·мм²/м`], ['Электропроводность', conductivity],
    ['Временное сопротивление разрыву', `≥ ${alloy.tensile} МПа`], ['Предел текучести', `≥ ${alloy.yieldStrength} МПа`], ['Относительное удлинение', `≥ ${alloy.elongation} %`],
  ];
  const others = busbars.filter(item => item !== p);
  const related = (title, items) => items.length ? `<h3>${title}</h3>${sizes(items, prefix)}` : '';
  return `<h1>${busbarName(p)}</h1><p class="shop-intro">Прессованная шина для токоведущих соединений. Толщина ${p.thickness} мм, ширина ${p.width} мм. Теоретическая масса метра ${weight(p)}.</p><div class="range-summary"><strong>${price(p, 1)}</strong><span>Цена за кг · ${p.availability || 'Наличие уточняется'}</span></div><div class="grade-list"><span>АД31Т</span><span>ГОСТ 15176-89</span><span>${p.section} мм²</span></div>
  ${section('Сортамент и технические характеристики', table([
    ['Наименование', 'Шина алюминиевая электротехническая'], ['Марка сплава', alloy.grade], ['Состояние материала', 'Т — закалка и естественное старение'], ['Толщина, мм', p.thickness], ['Ширина, мм', p.width], ['Площадь поперечного сечения, мм² (ГОСТ)', p.section], ['Длина по ГОСТ', lengthRange], ['Вес погонного метра', weight(p)], [`Вес шины ${p.length} м`, lengthWeight], ['Метров в 1 кг', metersKg], ['Метров в 1 тонне', metersTon], ['Длительно допустимый переменный ток', current(p.ac)], ['Длительно допустимый постоянный ток', current(p.dc)], ...properties, ['Стандарт', standard], ['Цена за кг', price(p, 1)], ['Цена за метр', price(p, p.kgPerMeter)], ['Цена за штуку (4 м)', price(p, mass(p, p.length))], ['Наличие', p.availability || unavailable],
  ]))}
  ${section(`Вес алюминиевой шины ${label}`, `<p>Для расчётов используется табличная масса ${weight(p)} на метр (табл. 1 ${standard}). Длина 4 м приведена как пример мерного отрезка.</p>${table([1, 2, 3, 4, 6, 10].map(length => [`${length} м`, weight(p, length)]), ['Длина', 'Теоретическая масса'])}<p>В одном килограмме — ${metersKg}, в тонне — ${metersTon}. Для прямоугольного сечения без скруглений масса m = a × b × ρ × L / 1000, где a и b — размеры в мм, ρ — плотность в г/см³, L — длина в метрах. Для ${size} расчёт без скруглений даёт ${number(p.thickness * p.width * alloy.density / 1000)} кг/м.</p><form class="weight-calculator" data-mass="${p.kgPerMeter}"><label>Длина, м <input type="number" name="length" min="0" step="any" value="4" required></label><output aria-live="polite">${lengthWeight}</output></form><script type="module" src="${prefix}busbar-calculator.js"></script>`)}
  ${section(`Какой ток выдерживает алюминиевая шина ${size}`, `${table([['Сечение', `${p.section} мм²`], ['Переменный ток', current(p.ac)], ['Постоянный ток', current(p.dc)], ['Расположение, температура воздуха, охлаждение и количество полос', 'По проекту электроустановки']])}<p>Токовую нагрузку определяют с учётом монтажа, нагрева, состояния сплава и охлаждения. Применимость значений ПУЭ (глава 1.3, таблица 1.3.31) для АД31Т и конкретной установки требует подтверждения.</p>`)}
  ${section(`ГОСТ и размеры алюминиевой шины ${label}`, `<p>${source('standard', 'ГОСТ 15176-89 — Шины прессованные электротехнического назначения из алюминия и алюминиевых сплавов. Технические условия')} (действует).</p>${table([['Допуск толщины', tolerance(p.thickness, p.diameter)], ['Допуск ширины', tolerance(p.width, p.diameter)], ['Допуск мерной длины', '+20 мм'], ['Косина реза', 'Не более 5°']])}<p>Требования к поверхности исключают трещины, расслоения, неметаллические включения и следы коррозии. Прямолинейность, скручивание и волнистость определяются ГОСТ 8617. Документы качества конкретной партии необходимо согласовать при заказе.</p><p>Источник допусков — таблица 2 и пп. 1.2.9, 1.2.10, 1.3.3–1.3.5 ${standard}.</p>`)}
  ${section(`Расшифровка обозначения шины ${label}`, `<p>Пример обозначения мерной шины — Шина АД31,Т ${fullSize} ГОСТ 15176.</p><p>АД31 — деформируемый сплав алюминия с магнием и кремнием, Т — закалённое и естественно состаренное состояние, ${p.thickness} — толщина, ${p.width} — ширина, ${p.length * 1000} — длина в мм. Изделие прессованное, прямоугольного сечения. Точность задаётся допусками стандарта.</p><p>ГОСТ также предусматривает шины без термообработки, Т1 (закалка и искусственное старение) и Т5 (неполная закалка и искусственное старение). Доступность этих исполнений согласуется отдельно.</p>`)}
  ${section(`Физические и механические свойства ${label}`, `${table([...properties, ['Химический состав, %', 'Si 0,20–0,60; Mg 0,45–0,90; Fe ≤ 0,50; Cu ≤ 0,10; Mn ≤ 0,10; Cr ≤ 0,10; Zn ≤ 0,20; Ti ≤ 0,15; остальные примеси: каждая ≤ 0,05, сумма ≤ 0,15; Al — остальное'], ['Теплопроводность', unavailable], ['Коррозионная стойкость', 'Зависит от среды и состояния поверхности']])}<p>Состав — ${source('composition', 'ГОСТ 4784-2019, табл. 6')}. Сопротивление — п. 1.3.7 ${standard}. Механические свойства — п. 1.3.6 ГОСТ 15176-89 и ${source('mechanics', 'ГОСТ 8617-2025, табл. 7')} для АД31Т нормальной прочности толщиной до 100 мм.</p>`)}
  ${section(`Цена алюминиевой шины ${label}`, `${table(priceRows, ['Единица измерения', 'Стоимость'])}<p>Для покупки укажите размер ${size}, требуемую длину, количество и состояние материала. Стоимость, наличие и доставка согласуются по запросу.</p>`)}
  ${section(`Применение алюминиевой шины ${size}`, `<p>Шина сечением ${p.section} мм² применяется при проектировании ошиновки распределительных шкафов, электрощитов, шинопроводов, трансформаторного оборудования и токоведущих соединений. Выбор размера определяется токовой нагрузкой, габаритами и механическими требованиями конкретной установки.</p>`)}
  ${section('Другие типоразмеры', related('Та же толщина', others.filter(item => item.thickness === p.thickness)) + related('Та же ширина', others.filter(item => item.width === p.width)) + related('Близкие по сечению', [...others].sort((a,b) => Math.abs(a.section-p.section)-Math.abs(b.section-p.section)).slice(0,3)) + related('Популярные размеры', others.slice(0,4)) + `<p><a href="${prefix}${busbarPath}">Все алюминиевые шины ↗</a></p>`)} `;
}
