// ═══════════════════════════════════════════════════════════════════════════
// GRAPH DATA SCIENCE (GDS) PROJECTIONS
// ═══════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// DROP EXISTING PROJECTIONS (if they exist)
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.graph.drop('distanceGraph', false) YIELD graphName;
CALL gds.graph.drop('timeGraph', false) YIELD graphName;
CALL gds.graph.drop('costGraph', false) YIELD graphName;
CALL gds.graph.drop('multiWeightGraph', false) YIELD graphName;

// ─────────────────────────────────────────────────────────────────────────────
// PROJECTION 1: Distance-based routing
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.graph.project(
  'distanceGraph',
  'City',
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['distance_km']
    }
  }
) YIELD graphName, nodeCount, relationshipCount;

// ─────────────────────────────────────────────────────────────────────────────
// PROJECTION 2: Time-based routing
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.graph.project(
  'timeGraph',
  'City',
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['travel_time']
    }
  }
) YIELD graphName, nodeCount, relationshipCount;

// ─────────────────────────────────────────────────────────────────────────────
// PROJECTION 3: Cost-based routing (fuel + tolls)
// ─────────────────────────────────────────────────────────────────────────────

// First, add a total_cost property combining fuel and toll
MATCH ()-[r:ROAD]->()
SET r.total_cost = r.fuel_cost + r.toll_cost;

CALL gds.graph.project(
  'costGraph',
  'City',
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['total_cost']
    }
  }
) YIELD graphName, nodeCount, relationshipCount;

// ─────────────────────────────────────────────────────────────────────────────
// PROJECTION 4: Multi-weight graph (all properties)
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.graph.project(
  'multiWeightGraph',
  'City',
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['distance_km', 'travel_time', 'fuel_cost', 'toll_cost', 'total_cost']
    }
  }
) YIELD graphName, nodeCount, relationshipCount;

// ─────────────────────────────────────────────────────────────────────────────
// VERIFY PROJECTIONS
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.graph.list() 
YIELD graphName, nodeCount, relationshipCount, schema
RETURN graphName, nodeCount, relationshipCount;
