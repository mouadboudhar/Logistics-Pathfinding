// ═══════════════════════════════════════════════════════════════════════════
// SAMPLE GRAPH ALGORITHM QUERIES
// ═══════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// DIJKSTRA: Shortest distance path
// ─────────────────────────────────────────────────────────────────────────────

MATCH (start:City {name: 'Casablanca'}), (end:City {name: 'Tanger'})
CALL gds.shortestPath.dijkstra.stream('distanceGraph', {
  sourceNode: start,
  targetNode: end,
  relationshipWeightProperty: 'distance_km'
})
YIELD index, sourceNode, targetNode, totalCost, nodeIds, costs, path
RETURN
  [nodeId IN nodeIds | gds.util.asNode(nodeId).name] AS route,
  totalCost AS total_distance_km,
  costs AS segment_distances;

// ─────────────────────────────────────────────────────────────────────────────
// DIJKSTRA: Fastest route (by time)
// ─────────────────────────────────────────────────────────────────────────────

MATCH (start:City {name: 'Casablanca'}), (end:City {name: 'Oujda'})
CALL gds.shortestPath.dijkstra.stream('timeGraph', {
  sourceNode: start,
  targetNode: end,
  relationshipWeightProperty: 'travel_time'
})
YIELD totalCost, nodeIds
RETURN
  [nodeId IN nodeIds | gds.util.asNode(nodeId).name] AS route,
  totalCost AS total_time_minutes,
  round(totalCost / 60.0, 2) AS total_time_hours;

// ─────────────────────────────────────────────────────────────────────────────
// DIJKSTRA: Cheapest route (fuel + tolls)
// ─────────────────────────────────────────────────────────────────────────────

MATCH (start:City {name: 'Casablanca'}), (end:City {name: 'Agadir'})
CALL gds.shortestPath.dijkstra.stream('costGraph', {
  sourceNode: start,
  targetNode: end,
  relationshipWeightProperty: 'total_cost'
})
YIELD totalCost, nodeIds
RETURN
  [nodeId IN nodeIds | gds.util.asNode(nodeId).name] AS route,
  round(totalCost, 2) AS total_cost_mad;

// ─────────────────────────────────────────────────────────────────────────────
// A* ALGORITHM: Uses heuristic for faster pathfinding
// ─────────────────────────────────────────────────────────────────────────────

// A* requires the heuristic properties (lat/lng) to be loaded into the GDS graph.
// Create a dedicated projection for A* (safe even if multiWeightGraph exists).
CALL gds.graph.drop('astarGraph', false) YIELD graphName;
CALL gds.graph.project(
  'astarGraph',
  {
    City: {
      properties: ['lat', 'lng']
    }
  },
  {
    ROAD: {
      type: 'ROAD',
      orientation: 'UNDIRECTED',
      properties: ['distance_km']
    }
  }
) YIELD graphName, nodeCount, relationshipCount;

MATCH (start:City {name: 'Casablanca'}), (end:City {name: 'Tanger'})
CALL gds.shortestPath.astar.stream('astarGraph', {
  sourceNode: start,
  targetNode: end,
  latitudeProperty: 'lat',
  longitudeProperty: 'lng',
  relationshipWeightProperty: 'distance_km'
})
YIELD totalCost, nodeIds
RETURN
  [nodeId IN nodeIds | gds.util.asNode(nodeId).name] AS route,
  totalCost AS total_distance_km;

// ─────────────────────────────────────────────────────────────────────────────
// YELP DELIVERY PROBLEM: Visit multiple cities
// ─────────────────────────────────────────────────────────────────────────────

// Find shortest route visiting Casablanca -> Rabat -> Fes -> Marrakech
MATCH (c1:City {name: 'Casablanca'}), (c2:City {name: 'Rabat'}), 
      (c3:City {name: 'Fes'}), (c4:City {name: 'Marrakech'})
CALL gds.shortestPath.dijkstra.stream('distanceGraph', {
  sourceNode: c1,
  targetNode: c2,
  relationshipWeightProperty: 'distance_km'
})
YIELD totalCost AS leg1
WITH leg1, c2, c3, c4
CALL gds.shortestPath.dijkstra.stream('distanceGraph', {
  sourceNode: c2,
  targetNode: c3,
  relationshipWeightProperty: 'distance_km'
})
YIELD totalCost AS leg2
WITH leg1, leg2, c3, c4
CALL gds.shortestPath.dijkstra.stream('distanceGraph', {
  sourceNode: c3,
  targetNode: c4,
  relationshipWeightProperty: 'distance_km'
})
YIELD totalCost AS leg3
RETURN leg1 + leg2 + leg3 AS total_route_km;

// ─────────────────────────────────────────────────────────────────────────────
// ALL SHORTEST PATHS FROM ONE CITY
// ─────────────────────────────────────────────────────────────────────────────

MATCH (start:City {name: 'Casablanca'})
CALL gds.allShortestPaths.dijkstra.stream('distanceGraph', {
  sourceNode: start,
  relationshipWeightProperty: 'distance_km'
})
YIELD targetNode, totalCost
WITH gds.util.asNode(targetNode) AS target, totalCost
WHERE target.name <> 'Casablanca'
RETURN target.name AS destination, round(totalCost, 1) AS distance_km
ORDER BY distance_km;

// ─────────────────────────────────────────────────────────────────────────────
// BETWEENNESS CENTRALITY: Find most important transit cities
// ─────────────────────────────────────────────────────────────────────────────

CALL gds.betweenness.stream('distanceGraph')
YIELD nodeId, score
WITH gds.util.asNode(nodeId) AS city, score
RETURN city.name AS city, round(score, 2) AS centrality_score
ORDER BY centrality_score DESC
LIMIT 10;
