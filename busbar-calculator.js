import { mass, number } from './catalog-busbars.js';

const calculator = document.querySelector('.weight-calculator');
const input = calculator.elements.namedItem('length');
const output = calculator.querySelector('output');
const product = { kgPerMeter: Number(calculator.dataset.mass) };
calculator.addEventListener('input', () => {
  output.textContent = input.validity.valid && Number.isFinite(input.valueAsNumber)
    ? `${number(mass(product, input.valueAsNumber))} кг`
    : 'Укажите длину';
});
calculator.addEventListener('submit', event => event.preventDefault());
