// ═══════════════════════════════════════════════════════════════════════════
// IMPORT OPENSTREETMAP DATA INTO NEO4J
// ═══════════════════════════════════════════════════════════════════════════
//
// This guide shows how to import real Moroccan road data from OpenStreetMap
// into Neo4j for production use.
//
// ═══════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 1: Using OSM2NEO4J (Recommended)
// ─────────────────────────────────────────────────────────────────────────────

/*
Step 1: Download Morocco OSM Data
---------------------------------
wget https://download.geofabrik.de/africa/morocco-latest.osm.pbf

Step 2: Install osm2neo4j
-------------------------
git clone https://github.com/neo4j-contrib/osm
cd osm
mvn clean install

Step 3: Import into Neo4j
-------------------------
java -jar target/osm-neo4j-*.jar \
  --input morocco-latest.osm.pbf \
  --database neo4j \
  --filter highway=motorway,trunk,primary,secondary

Step 4: Create Routing Graph
----------------------------
Run these queries in Neo4j Browser:
*/

// Create routing nodes from OSM nodes
MATCH (n:OSMNode)
WHERE n.highway IS NOT NULL
CREATE (c:City {
  osm_id: n.id,
  lat: n.location.latitude,
  lng: n.location.longitude,
  name: COALESCE(n.name, 'Node_' + toString(n.id))
});

// Create road relationships from OSM ways
MATCH (w:OSMWay)-[:FIRST_NODE]->(start:OSMNode)
MATCH (w)-[:LAST_NODE]->(end:OSMNode)
WHERE w.highway IN ['motorway', 'trunk', 'primary', 'secondary']
MATCH (c1:City {osm_id: start.id})
MATCH (c2:City {osm_id: end.id})
CREATE (c1)-[:ROAD {
  osm_id: w.id,
  road_type: w.highway,
  road_name: COALESCE(w.name, w.ref, 'Unknown'),
  maxspeed: COALESCE(toInteger(w.maxspeed), 50),
  distance_km: point.distance(
    point({latitude: c1.lat, longitude: c1.lng}),
    point({latitude: c2.lat, longitude: c2.lng})
  ) / 1000
}]->(c2);

// Calculate travel time and fuel cost
MATCH ()-[r:ROAD]->()
SET r.travel_time = (r.distance_km / r.maxspeed) * 60,
    r.fuel_cost = r.distance_km * 0.96,
    r.toll_cost = CASE 
      WHEN r.road_type = 'motorway' THEN r.distance_km * 0.25
      ELSE 0
    END,
    r.total_cost = r.fuel_cost + r.toll_cost;

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 2: Using Overpass API (For specific areas)
// ─────────────────────────────────────────────────────────────────────────────

/*
Step 1: Query Overpass API
--------------------------
Use this query at https://overpass-turbo.eu/

[out:json][timeout:300];
area["name"="Morocco"]->.morocco;
(
  way["highway"~"motorway|trunk|primary"](area.morocco);
);
out body;
>;
out skel qt;

Step 2: Export as GeoJSON

Step 3: Use APOC to import
*/

// Load GeoJSON with APOC
CALL apoc.load.json('file:///morocco_roads.geojson') YIELD value
UNWIND value.features AS feature
WITH feature
WHERE feature.geometry.type = 'LineString'
WITH feature, feature.geometry.coordinates AS coords
CREATE (r:RawRoad {
  osm_id: feature.id,
  name: feature.properties.name,
  highway: feature.properties.highway,
  coords: coords
});

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 3: Using GraphHopper Routing Engine
// ─────────────────────────────────────────────────────────────────────────────

/*
For production-grade routing with real road networks:

1. Set up GraphHopper with Morocco OSM data
2. Use GraphHopper API for routing
3. Store results in Neo4j for analytics

docker run -d --name graphhopper \
  -p 8989:8989 \
  -v /data:/data \
  graphhopper/graphhopper:latest \
  --input /data/morocco-latest.osm.pbf \
  --graph-location /data/graph-cache
*/

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATE IMPORTED DATA
// ─────────────────────────────────────────────────────────────────────────────

// Count nodes and relationships
MATCH (c:City) RETURN count(c) AS cities;
MATCH ()-[r:ROAD]->() RETURN count(r) AS roads;

// Check connectivity
MATCH (c:City)
OPTIONAL MATCH (c)-[r:ROAD]-()
WITH c, count(r) AS connections
WHERE connections = 0
RETURN c.name AS isolated_city;

// Verify distance calculations
MATCH (a:City)-[r:ROAD]->(b:City)
WHERE r.distance_km > 0
RETURN a.name, b.name, r.distance_km, r.travel_time
ORDER BY r.distance_km DESC
LIMIT 10;

// ─────────────────────────────────────────────────────────────────────────────
// CREATE GDS PROJECTIONS FOR IMPORTED DATA
// ─────────────────────────────────────────────────────────────────────────────

// After import, create graph projections
CALL gds.graph.project(
  'moroccoRoads',
  'City',
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['distance_km', 'travel_time', 'total_cost']
    }
  }
);

// Test Dijkstra on imported data
MATCH (start:City {name: 'Casablanca'}), (end:City {name: 'Tanger'})
CALL gds.shortestPath.dijkstra.stream('moroccoRoads', {
  sourceNode: start,
  targetNode: end,
  relationshipWeightProperty: 'distance_km'
})
YIELD totalCost, nodeIds
RETURN totalCost, [id IN nodeIds | gds.util.asNode(id).name] AS path;
