// Deneme güzergahları: [ad, enlem, boylam]
export const YOLLAR = [
  { ad: ['Ankara', 'İzmir'], km: 590, saat: 6.8, nokta: [['Ankara', 39.93, 32.85], ['Polatlı', 39.58, 32.15], ['Sivrihisar', 39.45, 31.54], ['Afyonkarahisar', 38.76, 30.54], ['Uşak', 38.67, 29.41], ['Salihli', 38.48, 28.14], ['İzmir', 38.42, 27.14]] },
  { ad: ['İstanbul', 'Antalya'], km: 700, saat: 8, nokta: [['İstanbul', 41.02, 29.05], ['Gebze', 40.8, 29.43], ['Bilecik', 40.14, 29.98], ['Kütahya', 39.42, 29.98], ['Afyonkarahisar', 38.76, 30.54], ['Burdur', 37.72, 30.29], ['Antalya', 36.9, 30.7]] },
  { ad: ['Trabzon', 'Erzurum'], km: 295, saat: 4.2, nokta: [['Trabzon', 41, 39.72], ['Gümüşhane', 40.46, 39.48], ['Bayburt', 40.26, 40.23], ['Aşkale', 39.92, 40.69], ['Erzurum', 39.9, 41.27]] },
];
export function guzergah(y, ters) { return ters ? { ...y, ad: [y.ad[1], y.ad[0]], nokta: [...y.nokta].reverse() } : y; }
