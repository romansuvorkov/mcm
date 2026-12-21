// ГОСТ 15176-89, табл. 1: размеры, сечение со скруглениями, масса и диаметр.
export const busbarPath = 'catalog/aluminiy/shina/';
export const busbarTitle = 'Алюминиевые шины';
export const sources = {
  standard: 'https://protect.gost.ru/gost/details/5652326d-1047-4787-add0-cbb83109b1fa',
  dimensions: 'https://meganorm.ru/Data2/1/4294849/4294849434.htm',
  composition: 'https://meganorm.ru/mega_doc/norm_update_01112025/gost_gosudarstvennyj-standart/0/gost_4784-2019_mezhgosudarstvennyj_standart_alyuminiy_i.html',
  mechanics: 'https://meganorm.ru/mega_doc/norm_update_31052025/gost_gosudarstvennyj-standart/0/gost_8617-2025_mezhgosudarstvennyy_standart_profili.html',
};

export const alloy = {
  grade: 'АД31', state: 'Т', density: 2.71, resistivity: 0.035,
  tensile: 127, yieldStrength: 69, elongation: 13,
};

// Порядок соответствует приоритетам из ТЗ. Прайс и наличие заполняются по данным поставщика.
export const busbars = [
  [5, 50, 249, 0.675, 50],
  [10, 100, 997, 2.701, 101],
  [4, 40, 159, 0.431, 40],
  [10, 120, 1197, 3.243, 120],
  [8, 80, 637, 1.725, 80],
  [6, 60, 357, 0.966, 60],
  [5, 40, 199, 0.540, 40],
  [4, 30, 119, 0.323, 30],
  [3, 30, 89, 0.242, 30],
  [3, 25, 74, 0.201, 25],
].map(([thickness, width, section, kgPerMeter, diameter]) => ({
  thickness, width, section, kgPerMeter, diameter,
  size: `${thickness}×${width}`,
  path: `${busbarPath}ad31t-${thickness}x${width}/`,
  length: 4, pricePerKg: null, availability: null,
  ac: null, dc: null,
}));

export const number = (value, digits = 3) => value.toLocaleString('ru-RU', { maximumFractionDigits: digits });
export const mass = (product, length) => product.kgPerMeter * length;
export const price = (product, kg) => product.pricePerKg == null ? 'По запросу' : `${number(product.pricePerKg * kg, 2)} ₽`;

export function tolerance(size, diameter) {
  const col = [30, 60, 100, 150].findIndex(limit => diameter <= limit);
  const row = [3, 6, 10, 15, 30, 50, 75, 100, 150].findIndex(limit => size <= limit);
  const values = [
    [0.20, 0.25, 0.30, 0.30], [0.25, 0.30, 0.35, 0.35], [0.30, 0.35, 0.40, 0.40],
    [0.35, 0.40, 0.45, 0.50], [0.45, 0.50, 0.50, 0.60], [null, 0.60, 0.60, 0.70],
    [null, 0.70, 0.70, 0.80], [null, null, 0.85, 0.90], [null, null, null, 1.10],
  ];
  return values[row]?.[col] == null ? 'Уточняется' : `±${number(values[row][col], 2)} мм`;
}
