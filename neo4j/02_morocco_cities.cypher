// ═══════════════════════════════════════════════════════════════════════════
// MOROCCAN CITIES DATA - MAJOR LOGISTICS HUBS
// ═══════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// CREATE CITY NODES
// Real coordinates from OpenStreetMap
// ─────────────────────────────────────────────────────────────────────────────

CREATE (casablanca:City {
  name: 'Casablanca',
  name_ar: 'الدار البيضاء',
  lat: 33.5731,
  lng: -7.5898,
  population: 3359000,
  is_port: true,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (rabat:City {
  name: 'Rabat',
  name_ar: 'الرباط',
  lat: 34.0209,
  lng: -6.8416,
  population: 577827,
  is_capital: true,
  is_port: true,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (tanger:City {
  name: 'Tanger',
  name_ar: 'طنجة',
  lat: 35.7595,
  lng: -5.8340,
  population: 947952,
  is_port: true,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (fes:City {
  name: 'Fes',
  name_ar: 'فاس',
  lat: 34.0181,
  lng: -5.0078,
  population: 1112072,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (marrakech:City {
  name: 'Marrakech',
  name_ar: 'مراكش',
  lat: 31.6295,
  lng: -7.9811,
  population: 928850,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (agadir:City {
  name: 'Agadir',
  name_ar: 'أكادير',
  lat: 30.4278,
  lng: -9.5981,
  population: 421844,
  is_port: true,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (meknes:City {
  name: 'Meknes',
  name_ar: 'مكناس',
  lat: 33.8731,
  lng: -5.5407,
  population: 632079,
  timezone: 'Africa/Casablanca'
});

CREATE (oujda:City {
  name: 'Oujda',
  name_ar: 'وجدة',
  lat: 34.6867,
  lng: -1.9114,
  population: 494252,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (kenitra:City {
  name: 'Kenitra',
  name_ar: 'القنيطرة',
  lat: 34.2610,
  lng: -6.5802,
  population: 431282,
  is_port: true,
  timezone: 'Africa/Casablanca'
});

CREATE (tetouan:City {
  name: 'Tetouan',
  name_ar: 'تطوان',
  lat: 35.5889,
  lng: -5.3626,
  population: 380787,
  timezone: 'Africa/Casablanca'
});

CREATE (safi:City {
  name: 'Safi',
  name_ar: 'آسفي',
  lat: 32.2994,
  lng: -9.2372,
  population: 308508,
  is_port: true,
  timezone: 'Africa/Casablanca'
});

CREATE (eljadida:City {
  name: 'El Jadida',
  name_ar: 'الجديدة',
  lat: 33.2316,
  lng: -8.5007,
  population: 194934,
  is_port: true,
  timezone: 'Africa/Casablanca'
});

CREATE (nador:City {
  name: 'Nador',
  name_ar: 'الناظور',
  lat: 35.1681,
  lng: -2.9287,
  population: 161726,
  is_port: true,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (beniMellal:City {
  name: 'Beni Mellal',
  name_ar: 'بني ملال',
  lat: 32.3373,
  lng: -6.3498,
  population: 192676,
  timezone: 'Africa/Casablanca'
});

CREATE (taza:City {
  name: 'Taza',
  name_ar: 'تازة',
  lat: 34.2100,
  lng: -4.0100,
  population: 148406,
  timezone: 'Africa/Casablanca'
});

CREATE (settat:City {
  name: 'Settat',
  name_ar: 'سطات',
  lat: 33.0017,
  lng: -7.6164,
  population: 142250,
  timezone: 'Africa/Casablanca'
});

CREATE (larache:City {
  name: 'Larache',
  name_ar: 'العرائش',
  lat: 35.1932,
  lng: -6.1560,
  population: 125008,
  is_port: true,
  timezone: 'Africa/Casablanca'
});

CREATE (khouribga:City {
  name: 'Khouribga',
  name_ar: 'خريبكة',
  lat: 32.8811,
  lng: -6.9063,
  population: 196196,
  timezone: 'Africa/Casablanca'
});

CREATE (ouarzazate:City {
  name: 'Ouarzazate',
  name_ar: 'ورزازات',
  lat: 30.9189,
  lng: -6.8936,
  population: 71067,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});

CREATE (errachidia:City {
  name: 'Errachidia',
  name_ar: 'الراشيدية',
  lat: 31.9314,
  lng: -4.4267,
  population: 92374,
  is_airport: true,
  timezone: 'Africa/Casablanca'
});
