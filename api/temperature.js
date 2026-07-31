// Philadelphia temperature for the archived v1 /about page.
// Open-Meteo (keyless) replaces the old keyed OpenWeather call.
// Contract: the about page truthiness-checks `celsius`, so values are
// pre-rounded integer STRINGS (old code used toFixed(0)); "0" must stay
// truthy where the number 0 would not.
//   200 { celsius: "23", fahrenheit: "73" }
//   any failure -> 200 { celsius: null, fahrenheit: null }   (line hides)

const OPEN_METEO =
  'https://api.open-meteo.com/v1/forecast?latitude=39.95&longitude=-75.16&current=temperature_2m';

module.exports = async (req, res) => {
  try {
    const r = await fetch(OPEN_METEO);
    if (!r.ok) throw new Error(`open-meteo ${r.status}`);
    const data = await r.json();
    const c = data && data.current && data.current.temperature_2m;
    if (typeof c !== 'number') throw new Error('unexpected shape');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=1800');
    res.status(200).json({ celsius: c.toFixed(0), fahrenheit: ((c * 9) / 5 + 32).toFixed(0) });
  } catch (err) {
    console.error('temperature function failed:', err);
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    res.status(200).json({ celsius: null, fahrenheit: null });
  }
};
