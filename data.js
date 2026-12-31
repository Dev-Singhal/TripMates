// Sample people, places and trips. Names, dates and prices follow the current app.
export const PICKS = { food: 'Food', nightlife: 'Nightlife', nature: 'Nature', adventure: 'Adventure', shopping: 'Shopping', wellness: 'Wellness', culture: 'Culture', road: 'Road trip', sports: 'Sports', spiritual: 'Spiritual places' };
const p = (name, last, age, city, rating, trips, picks, about, pos = '50% 20%') => ({ name, last, age, city, rating, trips, picks, about, pos });
export const PEOPLE = {
  sameer: p('Sameer', 'Sharma', 24, 'Delhi', '5.0', 13, ['food', 'adventure', 'sports', 'culture', 'nature'], 'Prefer relaxed trips, local food, and scenic places over packed sightseeing.', '62% 30%'),
  agastya: p('Agastya', 'Sinha', 24, 'Gurgaon', '4.9', 9, ['food', 'nature', 'adventure', 'nightlife'], 'I plan the mornings and leave the evenings open.', '50% 30%'),
  jiya: p('Jiya', 'Sharma', 24, 'Delhi', '5.0', 6, ['food', 'culture', 'nature', 'wellness'], 'Up for every sunrise. Happy to split a room.', '50% 20%'),
  meera: p('Meera', 'Nair', 23, 'Kochi', '4.8', 5, ['culture', 'shopping', 'food'], 'I travel for old towns and good coffee.', '50% 18%'),
  tara: p('Tara', 'Mehta', 25, 'Pune', '4.9', 11, ['nature', 'wellness', 'spiritual'], 'Long walks, short plans.', '55% 45%'),
  zoya: p('Zoya', 'Khan', 26, 'Mumbai', '5.0', 8, ['food', 'nightlife', 'road'], 'Window seat, loud playlist.', '40% 30%'),
  kavya: p('Kavya', 'Reddy', 25, 'Hyderabad', '4.7', 4, ['culture', 'spiritual', 'food'], 'Temples first, then lunch.', '45% 22%'),
  arjun: p('Arjun', 'Das', 27, 'Kolkata', '4.8', 7, ['sports', 'adventure', 'road'], 'I will find the cricket match.', '50% 16%'),
  rohan: p('Rohan', 'Verma', 26, 'Jaipur', '4.9', 10, ['adventure', 'nature', 'culture'], 'Slow roads, early starts.', '52% 20%'),
  nisha: p('Nisha', 'Iyer', 28, 'Chennai', '5.0', 14, ['wellness', 'nature', 'food'], 'Solo for years. Better with company.', '50% 25%'),
  mia: p('Mia', 'Fernandes', 24, 'Goa', '4.8', 6, ['nature', 'nightlife', 'food'], 'Local in Goa, tourist everywhere else.', '52% 30%'),
  vikram: p('Vikram', 'Rao', 29, 'Bengaluru', '4.9', 12, ['food', 'road', 'sports'], 'I drive, you pick the music.', '50% 25%'),
  ishaan: p('Ishaan', 'Gupta', 22, 'Delhi', '4.6', 3, ['adventure', 'nightlife', 'sports'], 'First long trip was last year. Hooked.', '50% 25%'),
  leo: p('Leo', 'Dsouza', 25, 'Mumbai', '4.8', 7, ['culture', 'road', 'nature'], 'Film camera, one lens.', '50% 40%'),
  elena: p('Elena', 'Roy', 23, 'Goa', '5.0', 5, ['wellness', 'nature', 'food'], 'Swims before breakfast.', '45% 30%'),
  you: p('Dev', 'Singhal', 24, 'Gurgaon', '5.0', 3, ['food', 'nature', 'culture'], 'I want to explore the place and its cafes.', '45% 22%'),
};
export const PLACES = {
  goa: { name: 'Goa', state: 'Goa', groups: 28, line: 'Beaches, nightlife, food', at: [15.4, 73.9], pos: '50% 70%' }, udupi: { name: 'Udupi', state: 'Karnataka', groups: 19, line: 'Quiet beaches, temples, dosas', at: [13.34, 74.75] }, jaipur: { name: 'Jaipur', state: 'Rajasthan', groups: 11, line: 'Forts, markets, cafes', at: [26.91, 75.79] },
  agra: { name: 'Agra', state: 'Uttar Pradesh', groups: 9, line: 'Monuments, street food', at: [27.18, 78.01] }, mussoorie: { name: 'Mussoorie', state: 'Uttarakhand', groups: 7, line: 'Hill walks, viewpoints', at: [30.46, 78.07] }, dharamshala: { name: 'Dharamshala', state: 'Himachal', groups: 14, line: 'Mountains, monasteries, cricket', at: [32.22, 76.32], pos: '50% 34%' },
  ladakh: { name: 'Leh', state: 'Ladakh', groups: 16, line: 'High passes, clear skies', at: [34.15, 77.58] }, nainital: { name: 'Nainital', state: 'Uttarakhand', groups: 8, line: 'Lake, pines, boats', at: [29.38, 79.45] },
};
const t = (place, dates, short, crew, cap, o = {}) => ({ place, dates, short, crew, cap, budget: '₹15,000–20,000', stay: 'Hotel', ride: 'Bus', pace: 'Relaxed', picks: ['food', 'nature', 'adventure', 'spiritual'], rules: ['No alcohol', 'Meet in public or online first'], ...o });
export const TRIPS = {
  agra: t('agra', '11–15 June', '11–15 Jun', ['vikram', 'nisha', 'zoya', 'arjun', 'kavya'], 6, { closes: 3, budget: '₹8,000–10,000', picks: ['food', 'culture'] }), mussoorie: t('mussoorie', '11–15 June', '11–15 Jun', ['tara', 'rohan', 'leo', 'elena', 'meera'], 6, { closes: 6, stay: 'Homestay', picks: ['nature', 'wellness', 'culture'] }), nainital: t('nainital', '20–22 June', '20–22 Jun', ['nisha', 'ishaan', 'mia'], 4, { closes: 8, stay: 'Hostel', budget: '₹6,000–8,000', picks: ['nature', 'food'] }),
  dharamshala: t('dharamshala', '11–15 August', '11–15 Aug', ['sameer', 'agastya', 'jiya'], 6), ladakh: t('ladakh', '7–9 August', '7–9 Aug', ['rohan', 'tara', 'arjun', 'leo'], 6, { pace: 'Balanced', ride: 'Car', stay: 'Homestay', budget: '₹25,000–30,000', picks: ['adventure', 'nature', 'road'] }), udupi: t('udupi', '12–14 August', '12–14 Aug', ['kavya', 'meera'], 5, { ride: 'Train', budget: '₹10,000–12,000', picks: ['food', 'spiritual', 'culture'] }),
  goa1: t('goa', '7–9 August', '7–9 Aug', ['tara', 'meera', 'zoya'], 5, { women: true, picks: ['food', 'nature'] }), goa2: t('goa', '11–15 August', '11–15 Aug', ['zoya', 'rohan', 'jiya'], 6, { picks: ['food', 'nature', 'culture'] }), goa3: t('goa', '12–14 August', '12–14 Aug', ['ishaan', 'mia', 'vikram', 'elena', 'leo', 'arjun'], 10, { pace: 'Packed', picks: ['nightlife', 'food', 'sports'], rules: ['Meet online first'], open: true }), goa4: t('goa', '12–14 August', '12–14 Aug', ['kavya', 'nisha', 'elena', 'tara'], 7, { women: true, picks: ['wellness', 'culture'] }), goa5: t('goa', '7–9 August', '7–9 Aug', ['arjun', 'rohan', 'agastya'], 5, { ride: 'Train', picks: ['adventure', 'road'], open: true }), goa6: t('goa', '11–15 August', '11–15 Aug', ['vikram', 'zoya', 'leo', 'nisha'], 6, { ride: 'Car', picks: ['road', 'food'] }),
  j2: t('jaipur', '14–16 August', '14–16 Aug', ['meera', 'leo', 'kavya'], 5, { stay: 'Homestay', ride: 'Train', picks: ['culture', 'shopping', 'food'] }), j3: t('jaipur', '21–24 August', '21–24 Aug', ['rohan', 'nisha'], 4, { budget: '₹8,000–10,000', picks: ['culture', 'nature'] }),
  g7: t('goa', '28–31 August', '28–31 Aug', ['mia', 'elena', 'vikram', 'you'], 5, { ride: 'Flight', picks: ['food', 'nature', 'nightlife'] }),
  jaipur: t('jaipur', '11–15 August', '11–15 Aug', ['sameer', 'agastya', 'jiya', 'you'], 6, { picks: ['food', 'culture', 'shopping'] }),
};
export const RULES = ['I prefer meeting first in public or online', 'I prefer no alcohol-focused plans', 'I’m comfortable sharing accommodation', 'I want to avoid late-night travel', 'I prefer public transport or verified cabs only'];
export const REVIEWS = [['jiya', 'Had an amazing adventure in Jaisalmer. A fun person to tag along with.', 'Jaisalmer'], ['zoya', 'Fun to travel with. I visited Goa with them and had an amazing time.', 'Goa'], ['rohan', 'Always on time, always knows where to eat.', 'Pushkar']];
