// ═══════════════════════════════════════════════════════════════════════════
// SMART LOGISTICS ROUTE OPTIMIZER - NEO4J SCHEMA
// ═══════════════════════════════════════════════════════════════════════════

// Clear existing data (CAREFUL - only for fresh setup)
// MATCH (n) DETACH DELETE n;

// ─────────────────────────────────────────────────────────────────────────────
// CONSTRAINTS & INDEXES
// ─────────────────────────────────────────────────────────────────────────────

// Unique constraint on City name
CREATE CONSTRAINT city_name_unique IF NOT EXISTS
FOR (c:City) REQUIRE c.name IS UNIQUE;

// Unique constraint on Intersection ID
CREATE CONSTRAINT intersection_id_unique IF NOT EXISTS
FOR (i:Intersection) REQUIRE i.osm_id IS UNIQUE;

// Index for faster lookups
CREATE INDEX city_coords IF NOT EXISTS FOR (c:City) ON (c.lat, c.lng);
CREATE INDEX intersection_coords IF NOT EXISTS FOR (i:Intersection) ON (i.lat, i.lng);

// Full-text index for city search
CREATE FULLTEXT INDEX city_search IF NOT EXISTS FOR (c:City) ON EACH [c.name, c.name_ar];
