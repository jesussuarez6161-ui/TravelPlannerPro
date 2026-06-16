
const CURRENCY_API_BASE = "https://api.frankfurter.app/latest";

const FALLBACK_RATES_USD = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  COP: 4100,
  JPY: 149.5,
  BRL: 4.97,
  CAD: 1.36,
  AUD: 1.53,
  MXN: 17.2,
  ARS: 870,
  PEN: 3.75,
  CLP: 950,
  CNY: 7.24,
  AED: 3.67,
  CHF: 0.90,
  KRW: 1325,
  INR: 83.1,
  NOK: 10.6,
  SEK: 10.4,
  DKK: 6.89,
};

async function convertCurrency(amount, from, to) {
 
  if (from === to) {
    return { amount, from, to, result: amount, rate: 1, simulated: false };
  }

  try {
    const url = `${CURRENCY_API_BASE}?amount=${amount}&from=${from}&to=${to}`;
    console.log("💱 Consultando Frankfurter:", url);

    const response = await fetch(url);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const result = data.rates[to];

    return { amount, from, to, result, rate: result / amount, simulated: false };

  } catch (error) {
    console.warn("⚠️ Frankfurter falló por CORS, usando tasas de respaldo:", error.message);
    return calculateFallback(amount, from, to);
  }
}

function calculateFallback(amount, from, to) {
  const rateFrom = FALLBACK_RATES_USD[from];
  const rateTo = FALLBACK_RATES_USD[to];

  if (!rateFrom || !rateTo) {
    throw new Error(`Moneda no soportada: ${from} o ${to}`);
  }

  const inUSD = amount / rateFrom;
  const result = inUSD * rateTo;
  const rate = rateTo / rateFrom;

  return { amount, from, to, result, rate, simulated: true };
}