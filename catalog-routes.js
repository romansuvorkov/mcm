export const metalRoutes = { brass: 'latun', bronze: 'bronza', copper: 'med', aluminum: 'aluminiy' };
export const kindRoutes = { sheet: 'list', wire: 'provoloka', rod: 'prutok', hex: 'shestigrannik', tube: 'truba', ingot: 'chushka' };
export const metalTitles = { brass: 'Латунный металлопрокат', bronze: 'Бронзовый металлопрокат', copper: 'Медный металлопрокат', aluminum: 'Алюминиевый металлопрокат' };
export function catalogPath(metal, kind) {
  return 'catalog/' + (metal ? metalRoutes[metal] + '/' : '') + (kind ? kindRoutes[kind] + '/' : '');
}
