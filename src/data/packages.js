export const CURRENCY = 'USD'

export const FEE_RATE = 0.05        // service fee
export const TAX_RATE = 0.08        // taxes
export const DEPOSIT_RATE = 0.25    // deposit option
export const FREE_CANCEL_DAYS = 14  // free cancellation window
export const PROMOS = { WANDER10: 0.1, FIRSTLIGHT: 0.05 }

export const packages = {
  'taj-mahal': {
    price: 540,
    stay: 'Heritage hotel, 3 nights',
    includes: ['Sunrise entry slot', 'Private guide', 'Agra Fort + Fatehpur Sikri transfers'],
  },
  santorini: {
    price: 890,
    stay: 'Cave suite in Oia, 3 nights',
    includes: ['Caldera walk guide', 'Red Beach boat', 'Ammoudi dinner'],
  },
  kyoto: {
    price: 960,
    stay: 'Machiya townhouse, 4 nights',
    includes: ['Fushimi Inari early access', 'Arashiyama guide', 'Gion evening walk'],
  },
  banff: {
    price: 780,
    stay: 'Lakeside lodge, 3 nights',
    includes: ['Lake Louise shuttle', 'Moraine Lake pass', 'Icefields tour'],
  },
  'machu-picchu': {
    price: 1120,
    stay: 'Aguas Calientes hotel, 3 nights',
    includes: ['Citadel entry + guide', 'Sun Gate hike', 'Train from Cusco'],
  },
  maldives: {
    price: 1480,
    stay: 'Water villa, 3 nights',
    includes: ['Speedboat transfer', 'Reef snorkel session', 'Sandbar picnic'],
  },
}