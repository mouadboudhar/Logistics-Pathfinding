// ═══════════════════════════════════════════════════════════════════════════
// MOROCCAN ROAD NETWORK - REAL DISTANCES & TRAVEL DATA
// ═══════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// ROAD RELATIONSHIP PROPERTIES:
//   distance_km    - Real road distance (not straight line)
//   speed_limit    - Average speed km/h for this road segment
//   travel_time    - Minutes to traverse this segment
//   fuel_cost      - Fuel cost in MAD (8L/100km, 12 MAD/L)
//   road_type      - highway, national, regional
//   toll_cost      - Toll in MAD (0 if free)
//   road_condition - good, fair, poor
// ─────────────────────────────────────────────────────────────────────────────

// Fuel calculation formula: (distance_km / 100) * 8 * 12 = distance_km * 0.96

// ═══════════════════════════════════════════════════════════════════════════
// NORTHERN CORRIDOR (A1/A3 Highway)
// ═══════════════════════════════════════════════════════════════════════════

MATCH (casa:City {name: 'Casablanca'}), (rabat:City {name: 'Rabat'})
CREATE (casa)-[:ROAD {
  distance_km: 87,
  speed_limit: 120,
  travel_time: 44,
  fuel_cost: 83.52,
  road_type: 'highway',
  toll_cost: 20,
  road_condition: 'good',
  road_name: 'A3'
}]->(rabat);

MATCH (rabat:City {name: 'Rabat'}), (kenitra:City {name: 'Kenitra'})
CREATE (rabat)-[:ROAD {
  distance_km: 40,
  speed_limit: 120,
  travel_time: 20,
  fuel_cost: 38.40,
  road_type: 'highway',
  toll_cost: 10,
  road_condition: 'good',
  road_name: 'A1'
}]->(kenitra);

MATCH (kenitra:City {name: 'Kenitra'}), (larache:City {name: 'Larache'})
CREATE (kenitra)-[:ROAD {
  distance_km: 115,
  speed_limit: 100,
  travel_time: 69,
  fuel_cost: 110.40,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'good',
  road_name: 'N1'
}]->(larache);

MATCH (larache:City {name: 'Larache'}), (tanger:City {name: 'Tanger'})
CREATE (larache)-[:ROAD {
  distance_km: 87,
  speed_limit: 100,
  travel_time: 52,
  fuel_cost: 83.52,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'good',
  road_name: 'N1'
}]->(tanger);

// Direct highway Rabat-Tanger
MATCH (rabat:City {name: 'Rabat'}), (tanger:City {name: 'Tanger'})
CREATE (rabat)-[:ROAD {
  distance_km: 250,
  speed_limit: 120,
  travel_time: 125,
  fuel_cost: 240.00,
  road_type: 'highway',
  toll_cost: 65,
  road_condition: 'good',
  road_name: 'A1'
}]->(tanger);

MATCH (tanger:City {name: 'Tanger'}), (tetouan:City {name: 'Tetouan'})
CREATE (tanger)-[:ROAD {
  distance_km: 60,
  speed_limit: 100,
  travel_time: 36,
  fuel_cost: 57.60,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'good',
  road_name: 'N2'
}]->(tetouan);

// ═══════════════════════════════════════════════════════════════════════════
// CENTRAL CORRIDOR (Casablanca - Fes - Oujda)
// ═══════════════════════════════════════════════════════════════════════════

MATCH (rabat:City {name: 'Rabat'}), (meknes:City {name: 'Meknes'})
CREATE (rabat)-[:ROAD {
  distance_km: 138,
  speed_limit: 120,
  travel_time: 69,
  fuel_cost: 132.48,
  road_type: 'highway',
  toll_cost: 35,
  road_condition: 'good',
  road_name: 'A2'
}]->(meknes);

MATCH (meknes:City {name: 'Meknes'}), (fes:City {name: 'Fes'})
CREATE (meknes)-[:ROAD {
  distance_km: 60,
  speed_limit: 120,
  travel_time: 30,
  fuel_cost: 57.60,
  road_type: 'highway',
  toll_cost: 15,
  road_condition: 'good',
  road_name: 'A2'
}]->(fes);

MATCH (fes:City {name: 'Fes'}), (taza:City {name: 'Taza'})
CREATE (fes)-[:ROAD {
  distance_km: 120,
  speed_limit: 100,
  travel_time: 72,
  fuel_cost: 115.20,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'good',
  road_name: 'N6'
}]->(taza);

MATCH (taza:City {name: 'Taza'}), (oujda:City {name: 'Oujda'})
CREATE (taza)-[:ROAD {
  distance_km: 223,
  speed_limit: 100,
  travel_time: 134,
  fuel_cost: 214.08,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N6'
}]->(oujda);

MATCH (oujda:City {name: 'Oujda'}), (nador:City {name: 'Nador'})
CREATE (oujda)-[:ROAD {
  distance_km: 144,
  speed_limit: 80,
  travel_time: 108,
  fuel_cost: 138.24,
  road_type: 'regional',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N2'
}]->(nador);

// ═══════════════════════════════════════════════════════════════════════════
// SOUTHERN CORRIDOR (Casablanca - Marrakech - Agadir)
// ═══════════════════════════════════════════════════════════════════════════

MATCH (casa:City {name: 'Casablanca'}), (settat:City {name: 'Settat'})
CREATE (casa)-[:ROAD {
  distance_km: 60,
  speed_limit: 120,
  travel_time: 30,
  fuel_cost: 57.60,
  road_type: 'highway',
  toll_cost: 15,
  road_condition: 'good',
  road_name: 'A7'
}]->(settat);

MATCH (settat:City {name: 'Settat'}), (marrakech:City {name: 'Marrakech'})
CREATE (settat)-[:ROAD {
  distance_km: 177,
  speed_limit: 120,
  travel_time: 89,
  fuel_cost: 169.92,
  road_type: 'highway',
  toll_cost: 45,
  road_condition: 'good',
  road_name: 'A7'
}]->(marrakech);

// Direct Casablanca - Marrakech
MATCH (casa:City {name: 'Casablanca'}), (marrakech:City {name: 'Marrakech'})
CREATE (casa)-[:ROAD {
  distance_km: 240,
  speed_limit: 120,
  travel_time: 120,
  fuel_cost: 230.40,
  road_type: 'highway',
  toll_cost: 60,
  road_condition: 'good',
  road_name: 'A7'
}]->(marrakech);

MATCH (marrakech:City {name: 'Marrakech'}), (agadir:City {name: 'Agadir'})
CREATE (marrakech)-[:ROAD {
  distance_km: 258,
  speed_limit: 100,
  travel_time: 155,
  fuel_cost: 247.68,
  road_type: 'highway',
  toll_cost: 50,
  road_condition: 'good',
  road_name: 'A7'
}]->(agadir);

// ═══════════════════════════════════════════════════════════════════════════
// ATLANTIC COAST CORRIDOR
// ═══════════════════════════════════════════════════════════════════════════

MATCH (casa:City {name: 'Casablanca'}), (eljadida:City {name: 'El Jadida'})
CREATE (casa)-[:ROAD {
  distance_km: 96,
  speed_limit: 120,
  travel_time: 48,
  fuel_cost: 92.16,
  road_type: 'highway',
  toll_cost: 25,
  road_condition: 'good',
  road_name: 'A5'
}]->(eljadida);

MATCH (eljadida:City {name: 'El Jadida'}), (safi:City {name: 'Safi'})
CREATE (eljadida)-[:ROAD {
  distance_km: 136,
  speed_limit: 80,
  travel_time: 102,
  fuel_cost: 130.56,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N1'
}]->(safi);

MATCH (safi:City {name: 'Safi'}), (agadir:City {name: 'Agadir'})
CREATE (safi)-[:ROAD {
  distance_km: 174,
  speed_limit: 80,
  travel_time: 131,
  fuel_cost: 167.04,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N1'
}]->(agadir);

// ═══════════════════════════════════════════════════════════════════════════
// INTERIOR CONNECTIONS
// ═══════════════════════════════════════════════════════════════════════════

MATCH (settat:City {name: 'Settat'}), (khouribga:City {name: 'Khouribga'})
CREATE (settat)-[:ROAD {
  distance_km: 79,
  speed_limit: 80,
  travel_time: 59,
  fuel_cost: 75.84,
  road_type: 'regional',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'R308'
}]->(khouribga);

MATCH (khouribga:City {name: 'Khouribga'}), (beniMellal:City {name: 'Beni Mellal'})
CREATE (khouribga)-[:ROAD {
  distance_km: 70,
  speed_limit: 80,
  travel_time: 53,
  fuel_cost: 67.20,
  road_type: 'regional',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'R312'
}]->(beniMellal);

MATCH (beniMellal:City {name: 'Beni Mellal'}), (marrakech:City {name: 'Marrakech'})
CREATE (beniMellal)-[:ROAD {
  distance_km: 196,
  speed_limit: 80,
  travel_time: 147,
  fuel_cost: 188.16,
  road_type: 'regional',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N8'
}]->(marrakech);

MATCH (marrakech:City {name: 'Marrakech'}), (ouarzazate:City {name: 'Ouarzazate'})
CREATE (marrakech)-[:ROAD {
  distance_km: 196,
  speed_limit: 60,
  travel_time: 196,
  fuel_cost: 188.16,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N9'
}]->(ouarzazate);

MATCH (ouarzazate:City {name: 'Ouarzazate'}), (errachidia:City {name: 'Errachidia'})
CREATE (ouarzazate)-[:ROAD {
  distance_km: 256,
  speed_limit: 60,
  travel_time: 256,
  fuel_cost: 245.76,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'poor',
  road_name: 'N10'
}]->(errachidia);

MATCH (errachidia:City {name: 'Errachidia'}), (meknes:City {name: 'Meknes'})
CREATE (errachidia)-[:ROAD {
  distance_km: 360,
  speed_limit: 60,
  travel_time: 360,
  fuel_cost: 345.60,
  road_type: 'national',
  toll_cost: 0,
  road_condition: 'fair',
  road_name: 'N13'
}]->(meknes);

// ═══════════════════════════════════════════════════════════════════════════
// MAKE ALL ROADS BIDIRECTIONAL
// ═══════════════════════════════════════════════════════════════════════════

MATCH (a:City)-[r:ROAD]->(b:City)
WHERE NOT EXISTS((b)-[:ROAD]->(a))
CREATE (b)-[:ROAD {
  distance_km: r.distance_km,
  speed_limit: r.speed_limit,
  travel_time: r.travel_time,
  fuel_cost: r.fuel_cost,
  road_type: r.road_type,
  toll_cost: r.toll_cost,
  road_condition: r.road_condition,
  road_name: r.road_name
}]->(a);
