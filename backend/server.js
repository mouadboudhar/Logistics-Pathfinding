const express = require('express');
const neo4j = require('neo4j-driver');
const cors = require('cors');

// Load local environment variables (optional)
try {
  require('dotenv').config({ path: require('path').join(__dirname, '.env') });
} catch (_) {
  // dotenv is optional; fallback to process.env/defaults
}

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3001;

// ─────────────────────────────────────────────────────────────────────────────
// NEO4J CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────
const NEO4J_URI = process.env.NEO4J_URI || 'bolt://localhost:7687';
const NEO4J_USER = process.env.NEO4J_USER || 'neo4j';
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD || 'neo4j';

const driver = neo4j.driver(
  NEO4J_URI,
  neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD),
  {
    maxConnectionPoolSize: 50,
    connectionAcquisitionTimeout: 30000,
    connectionTimeout: 30000,
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// FUEL & COST CONFIGURATION (Default values)
// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  fuelConsumptionPer100Km: 8, // Liters per 100km
  fuelPricePerLiter: 12,      // MAD per liter
  defaultSpeedKmh: 80,        // Default speed if not specified
};

// Helper to get config from request (query params or body)
function getConfig(req) {
  const fromQuery = req.query || {};
  const fromBody = req.body?.config || {};
  
  return {
    fuelConsumptionPer100Km: parseFloat(fromQuery.fuelConsumption || fromBody.fuelConsumptionPer100Km) || DEFAULT_CONFIG.fuelConsumptionPer100Km,
    fuelPricePerLiter: parseFloat(fromQuery.fuelPrice || fromBody.fuelPricePerLiter) || DEFAULT_CONFIG.fuelPricePerLiter,
    defaultSpeedKmh: parseFloat(fromQuery.defaultSpeed || fromBody.defaultSpeedKmh) || DEFAULT_CONFIG.defaultSpeedKmh,
  };
}

// Calculate fuel cost based on distance and config
function calculateFuelCost(distanceKm, config) {
  const litersUsed = (distanceKm / 100) * config.fuelConsumptionPer100Km;
  return litersUsed * config.fuelPricePerLiter;
}

// Graph projection names
const GRAPHS = {
  distance: 'distanceGraph',
  time: 'timeGraph',
  cost: 'costGraph',
};

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function toNumber(val) {
  if (val === null || val === undefined) return 0;
  return typeof val.toNumber === 'function' ? val.toNumber() : Number(val);
}

async function verifyConnection() {
  const session = driver.session();
  try {
    await session.run('RETURN 1');
    return { connected: true };
  } catch (err) {
    return { connected: false, error: err.message };
  } finally {
    await session.close();
  }
}

async function getAllCities() {
  const session = driver.session();
  try {
    const result = await session.run(`
      MATCH (c:City)
      RETURN c.name AS name, c.lat AS lat, c.lng AS lng, 
             c.population AS population, c.is_port AS isPort,
             c.is_airport AS isAirport
      ORDER BY c.name
    `);
    return result.records.map((r) => ({
      name: r.get('name'),
      lat: r.get('lat'),
      lng: r.get('lng'),
      population: toNumber(r.get('population')),
      isPort: r.get('isPort') || false,
      isAirport: r.get('isAirport') || false,
    }));
  } finally {
    await session.close();
  }
}

async function getAllRoads() {
  const session = driver.session();
  try {
    const result = await session.run(`
      MATCH (a:City)-[r:ROAD]->(b:City)
      WHERE id(a) < id(b)
      RETURN a.name AS from, a.lat AS fromLat, a.lng AS fromLng,
             b.name AS to, b.lat AS toLat, b.lng AS toLng,
             r.distance_km AS distance, r.travel_time AS travelTime,
             r.fuel_cost AS fuelCost, r.toll_cost AS tollCost,
             r.road_type AS roadType, r.road_name AS roadName
      ORDER BY a.name, b.name
    `);
    return result.records.map((r) => ({
      from: r.get('from'),
      fromCoords: [r.get('fromLat'), r.get('fromLng')],
      to: r.get('to'),
      toCoords: [r.get('toLat'), r.get('toLng')],
      distance: toNumber(r.get('distance')),
      travelTime: toNumber(r.get('travelTime')),
      fuelCost: toNumber(r.get('fuelCost')),
      tollCost: toNumber(r.get('tollCost')),
      roadType: r.get('roadType'),
      roadName: r.get('roadName'),
    }));
  } finally {
    await session.close();
  }
}

async function findCityByName(session, name) {
  const result = await session.run(
    `MATCH (c:City) WHERE toLower(c.name) = toLower($name) RETURN c, id(c) AS id`,
    { name }
  );
  if (result.records.length === 0) return null;
  const rec = result.records[0];
  const node = rec.get('c').properties;
  return {
    id: toNumber(rec.get('id')),
    name: node.name,
    lat: node.lat,
    lng: node.lng,
  };
}

async function ensureGraphExists(session, graphName, weightProperty) {
  const check = await session.run(
    'CALL gds.graph.exists($name) YIELD exists RETURN exists',
    { name: graphName }
  );
  const exists = check.records[0]?.get('exists') ?? false;

  if (!exists) {
    console.log(`[GDS] Creating graph projection '${graphName}'...`);
    
    // For cost graph, ensure total_cost property exists
    if (weightProperty === 'total_cost') {
      await session.run(`
        MATCH ()-[r:ROAD]->()
        WHERE r.total_cost IS NULL
        SET r.total_cost = COALESCE(r.fuel_cost, 0) + COALESCE(r.toll_cost, 0)
      `);
    }

    await session.run(
      `CALL gds.graph.project(
        $name,
        'City',
        {
          ROAD: {
            type: 'ROAD',
            orientation: 'UNDIRECTED',
            properties: $props
          }
        }
      )`,
      { name: graphName, props: [weightProperty] }
    );
    console.log(`[GDS] Graph '${graphName}' created.`);
  }
}

async function runDijkstra(session, graphName, startId, endId, weightProperty) {
  const result = await session.run(
    `MATCH (start:City), (end:City)
     WHERE id(start) = $startId AND id(end) = $endId
     CALL gds.shortestPath.dijkstra.stream($graphName, {
       sourceNode: start,
       targetNode: end,
       relationshipWeightProperty: $weight
     })
     YIELD totalCost, nodeIds, costs
     RETURN totalCost, nodeIds, costs`,
    { graphName, startId, endId, weight: weightProperty }
  );
  return result.records[0] || null;
}

async function getRouteDetails(session, nodeIds, config = DEFAULT_CONFIG) {
  const result = await session.run(
    `UNWIND $nodeIds AS nodeId
     MATCH (c:City) WHERE id(c) = nodeId
     RETURN c.name AS name, c.lat AS lat, c.lng AS lng, id(c) AS id`,
    { nodeIds }
  );
  
  // Preserve order from nodeIds
  const cityMap = {};
  result.records.forEach(r => {
    cityMap[toNumber(r.get('id'))] = {
      name: r.get('name'),
      lat: r.get('lat'),
      lng: r.get('lng'),
    };
  });
  const cities = nodeIds.map(id => cityMap[id]);

  // Get road details between consecutive cities
  const segments = [];
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const segResult = await session.run(
      `MATCH (a:City)-[r:ROAD]->(b:City)
       WHERE id(a) = $fromId AND id(b) = $toId
       RETURN r.distance_km AS distance, r.travel_time AS travelTime,
              r.fuel_cost AS fuelCost, r.toll_cost AS tollCost,
              r.road_type AS roadType, r.road_name AS roadName`,
      { fromId: nodeIds[i], toId: nodeIds[i + 1] }
    );
    if (segResult.records.length > 0) {
      const seg = segResult.records[0];
      const distance = toNumber(seg.get('distance'));
      // Recalculate fuel cost based on user config
      const calculatedFuelCost = calculateFuelCost(distance, config);
      segments.push({
        from: cities[i].name,
        to: cities[i + 1].name,
        distance: distance,
        travelTime: toNumber(seg.get('travelTime')),
        fuelCost: Math.round(calculatedFuelCost * 100) / 100,
        tollCost: toNumber(seg.get('tollCost')),
        roadType: seg.get('roadType'),
        roadName: seg.get('roadName'),
      });
    }
  }

  return { cities, segments };
}

// ═══════════════════════════════════════════════════════════════════════════
// API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════

// Health check
app.get('/api/health', async (_req, res) => {
  const dbStatus = await verifyConnection();
  res.status(dbStatus.connected ? 200 : 503).json({
    status: dbStatus.connected ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    database: dbStatus,
    config: DEFAULT_CONFIG,
  });
});

// List all cities
app.get('/api/cities', async (_req, res) => {
  try {
    const cities = await getAllCities();
    res.json({ count: cities.length, cities });
  } catch (err) {
    console.error('[Cities] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch cities', details: err.message });
  }
});

// List all roads
app.get('/api/roads', async (_req, res) => {
  try {
    const roads = await getAllRoads();
    res.json({ count: roads.length, roads });
  } catch (err) {
    console.error('[Roads] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch roads', details: err.message });
  }
});

// Network statistics
app.get('/api/stats', async (_req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(`
      MATCH (c:City)
      WITH count(c) AS cityCount
      MATCH ()-[r:ROAD]->()
      WITH cityCount, count(r)/2 AS roadCount, sum(r.distance_km)/2 AS totalKm
      RETURN cityCount, roadCount, totalKm
    `);
    const rec = result.records[0];
    res.json({
      cities: toNumber(rec.get('cityCount')),
      roads: toNumber(rec.get('roadCount')),
      totalNetworkKm: Math.round(toNumber(rec.get('totalKm'))),
      fuelConfig: DEFAULT_CONFIG,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await session.close();
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE ENDPOINTS
// ─────────────────────────────────────────────────────────────────────────────

// Shortest distance route
app.get('/api/route/shortest', async (req, res) => {
  const { from = 'Casablanca', to = 'Tanger' } = req.query;
  const config = getConfig(req);
  const session = driver.session();

  try {
    console.log(`[Route/Shortest] ${from} → ${to} (config: ${JSON.stringify(config)})`);

    const startCity = await findCityByName(session, from);
    const endCity = await findCityByName(session, to);

    if (!startCity || !endCity) {
      const cities = await getAllCities();
      return res.status(404).json({
        error: 'City not found',
        requested: { from, to },
        found: { start: startCity?.name, end: endCity?.name },
        availableCities: cities.map(c => c.name),
      });
    }

    await ensureGraphExists(session, GRAPHS.distance, 'distance_km');
    const pathRecord = await runDijkstra(session, GRAPHS.distance, startCity.id, endCity.id, 'distance_km');

    if (!pathRecord) {
      return res.status(404).json({
        error: 'No path found',
        reason: 'Cities may not be connected',
        from: startCity.name,
        to: endCity.name,
      });
    }

    const totalDistance = toNumber(pathRecord.get('totalCost'));
    const nodeIds = pathRecord.get('nodeIds').map(toNumber);
    const { cities, segments } = await getRouteDetails(session, nodeIds, config);

    const totalTime = segments.reduce((sum, s) => sum + s.travelTime, 0);
    const totalFuelCost = segments.reduce((sum, s) => sum + s.fuelCost, 0);
    const totalTollCost = segments.reduce((sum, s) => sum + s.tollCost, 0);

    res.json({
      success: true,
      optimizedFor: 'shortest_distance',
      config,
      route: {
        from: startCity.name,
        to: endCity.name,
        path: cities.map(c => c.name),
        coordinates: cities.map(c => [c.lat, c.lng]),
        segments,
      },
      totals: {
        distance_km: Math.round(totalDistance * 10) / 10,
        time_minutes: Math.round(totalTime),
        time_hours: Math.round(totalTime / 60 * 10) / 10,
        fuel_cost_mad: Math.round(totalFuelCost * 100) / 100,
        toll_cost_mad: Math.round(totalTollCost * 100) / 100,
        total_cost_mad: Math.round((totalFuelCost + totalTollCost) * 100) / 100,
      },
    });
  } catch (err) {
    console.error('[Route/Shortest] Error:', err.message);
    res.status(500).json({ error: 'Failed to calculate route', details: err.message });
  } finally {
    await session.close();
  }
});

// Fastest time route
app.get('/api/route/fastest', async (req, res) => {
  const { from = 'Casablanca', to = 'Tanger' } = req.query;
  const config = getConfig(req);
  const session = driver.session();

  try {
    console.log(`[Route/Fastest] ${from} → ${to} (config: ${JSON.stringify(config)})`);

    const startCity = await findCityByName(session, from);
    const endCity = await findCityByName(session, to);

    if (!startCity || !endCity) {
      const cities = await getAllCities();
      return res.status(404).json({
        error: 'City not found',
        availableCities: cities.map(c => c.name),
      });
    }

    await ensureGraphExists(session, GRAPHS.time, 'travel_time');
    const pathRecord = await runDijkstra(session, GRAPHS.time, startCity.id, endCity.id, 'travel_time');

    if (!pathRecord) {
      return res.status(404).json({ error: 'No path found' });
    }

    const totalTime = toNumber(pathRecord.get('totalCost'));
    const nodeIds = pathRecord.get('nodeIds').map(toNumber);
    const { cities, segments } = await getRouteDetails(session, nodeIds, config);

    const totalDistance = segments.reduce((sum, s) => sum + s.distance, 0);
    const totalFuelCost = segments.reduce((sum, s) => sum + s.fuelCost, 0);
    const totalTollCost = segments.reduce((sum, s) => sum + s.tollCost, 0);

    res.json({
      success: true,
      optimizedFor: 'fastest_time',
      config,
      route: {
        from: startCity.name,
        to: endCity.name,
        path: cities.map(c => c.name),
        coordinates: cities.map(c => [c.lat, c.lng]),
        segments,
      },
      totals: {
        distance_km: Math.round(totalDistance * 10) / 10,
        time_minutes: Math.round(totalTime),
        time_hours: Math.round(totalTime / 60 * 10) / 10,
        fuel_cost_mad: Math.round(totalFuelCost * 100) / 100,
        toll_cost_mad: Math.round(totalTollCost * 100) / 100,
        total_cost_mad: Math.round((totalFuelCost + totalTollCost) * 100) / 100,
      },
    });
  } catch (err) {
    console.error('[Route/Fastest] Error:', err.message);
    res.status(500).json({ error: 'Failed to calculate route', details: err.message });
  } finally {
    await session.close();
  }
});

// Cheapest cost route
app.get('/api/route/cheapest', async (req, res) => {
  const { from = 'Casablanca', to = 'Tanger' } = req.query;
  const config = getConfig(req);
  const session = driver.session();

  try {
    console.log(`[Route/Cheapest] ${from} → ${to} (config: ${JSON.stringify(config)})`);

    const startCity = await findCityByName(session, from);
    const endCity = await findCityByName(session, to);

    if (!startCity || !endCity) {
      const cities = await getAllCities();
      return res.status(404).json({
        error: 'City not found',
        availableCities: cities.map(c => c.name),
      });
    }

    await ensureGraphExists(session, GRAPHS.cost, 'total_cost');
    const pathRecord = await runDijkstra(session, GRAPHS.cost, startCity.id, endCity.id, 'total_cost');

    if (!pathRecord) {
      return res.status(404).json({ error: 'No path found' });
    }

    const nodeIds = pathRecord.get('nodeIds').map(toNumber);
    const { cities, segments } = await getRouteDetails(session, nodeIds, config);

    const totalDistance = segments.reduce((sum, s) => sum + s.distance, 0);
    const totalTime = segments.reduce((sum, s) => sum + s.travelTime, 0);
    const totalFuelCost = segments.reduce((sum, s) => sum + s.fuelCost, 0);
    const totalTollCost = segments.reduce((sum, s) => sum + s.tollCost, 0);

    res.json({
      success: true,
      optimizedFor: 'cheapest_cost',
      config,
      route: {
        from: startCity.name,
        to: endCity.name,
        path: cities.map(c => c.name),
        coordinates: cities.map(c => [c.lat, c.lng]),
        segments,
      },
      totals: {
        distance_km: Math.round(totalDistance * 10) / 10,
        time_minutes: Math.round(totalTime),
        time_hours: Math.round(totalTime / 60 * 10) / 10,
        fuel_cost_mad: Math.round(totalFuelCost * 100) / 100,
        toll_cost_mad: Math.round(totalTollCost * 100) / 100,
        total_cost_mad: Math.round((totalFuelCost + totalTollCost) * 100) / 100,
      },
    });
  } catch (err) {
    console.error('[Route/Cheapest] Error:', err.message);
    res.status(500).json({ error: 'Failed to calculate route', details: err.message });
  } finally {
    await session.close();
  }
});

// General route with optimize parameter
app.get('/api/route', async (req, res) => {
  const { from = 'Casablanca', to = 'Tanger', optimize = 'distance' } = req.query;
  
  // Map optimize param to endpoint
  const handlers = {
    distance: '/api/route/shortest',
    time: '/api/route/fastest',
    cost: '/api/route/cheapest',
  };

  // Modify request and forward
  req.url = `${handlers[optimize] || handlers.distance}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  app.handle(req, res);
});

// Multi-stop route
app.post('/api/route/multi', async (req, res) => {
  const { stops = [], optimize = 'distance' } = req.body;
  const config = getConfig(req);
  const session = driver.session();

  if (stops.length < 2) {
    return res.status(400).json({ error: 'At least 2 stops required' });
  }

  try {
    console.log(`[Route/Multi] ${stops.join(' → ')} (optimize: ${optimize}, config: ${JSON.stringify(config)})`);

    // Resolve all cities
    const resolvedCities = [];
    for (const stop of stops) {
      const city = await findCityByName(session, stop);
      if (!city) {
        const allCities = await getAllCities();
        return res.status(404).json({
          error: `City not found: ${stop}`,
          availableCities: allCities.map(c => c.name),
        });
      }
      resolvedCities.push(city);
    }

    // Determine graph and weight
    const graphConfig = {
      distance: { graph: GRAPHS.distance, weight: 'distance_km' },
      time: { graph: GRAPHS.time, weight: 'travel_time' },
      cost: { graph: GRAPHS.cost, weight: 'total_cost' },
    };
    const { graph, weight } = graphConfig[optimize] || graphConfig.distance;

    await ensureGraphExists(session, graph, weight);

    // Calculate route for each leg
    const allCoordinates = [];
    const allSegments = [];
    const legDetails = [];
    let totalDistance = 0, totalTime = 0, totalFuelCost = 0, totalTollCost = 0;

    for (let i = 0; i < resolvedCities.length - 1; i++) {
      const startCity = resolvedCities[i];
      const endCity = resolvedCities[i + 1];

      const pathRecord = await runDijkstra(session, graph, startCity.id, endCity.id, weight);

      if (!pathRecord) {
        return res.status(404).json({
          error: `No path found between ${startCity.name} and ${endCity.name}`,
        });
      }

      const nodeIds = pathRecord.get('nodeIds').map(toNumber);
      const { cities, segments } = await getRouteDetails(session, nodeIds, config);

      const coordsToAdd = i === 0 ? cities : cities.slice(1);
      allCoordinates.push(...coordsToAdd.map(c => [c.lat, c.lng]));
      allSegments.push(...segments);

      const legDistance = segments.reduce((sum, s) => sum + s.distance, 0);
      const legTime = segments.reduce((sum, s) => sum + s.travelTime, 0);
      const legFuel = segments.reduce((sum, s) => sum + s.fuelCost, 0);
      const legToll = segments.reduce((sum, s) => sum + s.tollCost, 0);

      legDetails.push({
        from: startCity.name,
        to: endCity.name,
        path: cities.map(c => c.name),
        distance_km: Math.round(legDistance * 10) / 10,
        time_minutes: Math.round(legTime),
        cost_mad: Math.round((legFuel + legToll) * 100) / 100,
      });

      totalDistance += legDistance;
      totalTime += legTime;
      totalFuelCost += legFuel;
      totalTollCost += legToll;
    }

    res.json({
      success: true,
      optimizedFor: optimize,
      config,
      stops: stops.length,
      route: {
        path: resolvedCities.map(c => c.name),
        coordinates: allCoordinates,
        legs: legDetails,
        segments: allSegments,
      },
      totals: {
        distance_km: Math.round(totalDistance * 10) / 10,
        time_minutes: Math.round(totalTime),
        time_hours: Math.round(totalTime / 60 * 10) / 10,
        fuel_cost_mad: Math.round(totalFuelCost * 100) / 100,
        toll_cost_mad: Math.round(totalTollCost * 100) / 100,
        total_cost_mad: Math.round((totalFuelCost + totalTollCost) * 100) / 100,
      },
    });
  } catch (err) {
    console.error('[Route/Multi] Error:', err.message);
    res.status(500).json({ error: 'Failed to calculate route', details: err.message });
  } finally {
    await session.close();
  }
});

// Refresh graph projections
app.post('/api/graph/refresh', async (_req, res) => {
  const session = driver.session();
  try {
    // Update total_cost
    await session.run(`
      MATCH ()-[r:ROAD]->()
      SET r.total_cost = COALESCE(r.fuel_cost, 0) + COALESCE(r.toll_cost, 0)
    `);

    // Drop existing graphs
    for (const graphName of Object.values(GRAPHS)) {
      try {
        await session.run('CALL gds.graph.drop($name, false)', { name: graphName });
      } catch (e) { /* ignore */ }
    }

    // Recreate
    await ensureGraphExists(session, GRAPHS.distance, 'distance_km');
    await ensureGraphExists(session, GRAPHS.time, 'travel_time');
    await ensureGraphExists(session, GRAPHS.cost, 'total_cost');

    res.json({ success: true, message: 'All graph projections recreated' });
  } catch (err) {
    console.error('[Graph/Refresh] Error:', err.message);
    res.status(500).json({ error: 'Failed to refresh graphs', details: err.message });
  } finally {
    await session.close();
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// SERVER STARTUP
// ═══════════════════════════════════════════════════════════════════════════

const server = app.listen(PORT, async () => {
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('   🚚 SMART LOGISTICS ROUTE OPTIMIZER');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(`\n🚀 Server: http://localhost:${PORT}\n`);
  console.log('📡 Endpoints:');
  console.log('   GET  /api/health              - Health check');
  console.log('   GET  /api/cities              - List all cities');
  console.log('   GET  /api/roads               - List all roads');
  console.log('   GET  /api/stats               - Network statistics');
  console.log('   GET  /api/route/shortest      - Shortest distance');
  console.log('   GET  /api/route/fastest       - Fastest time');
  console.log('   GET  /api/route/cheapest      - Cheapest cost');
  console.log('   GET  /api/route?optimize=X    - General route');
  console.log('   POST /api/route/multi         - Multi-stop route');
  console.log('   POST /api/graph/refresh       - Recreate GDS graphs\n');

  try {
    const connStatus = await verifyConnection();
    if (!connStatus.connected) {
      console.error('❌ Cannot connect to Neo4j:', connStatus.error);
      return;
    }
    console.log('✅ Connected to Neo4j at', NEO4J_URI);

    const cities = await getAllCities();
    console.log(`\n📍 Cities: ${cities.length}`);
    cities.forEach(c => console.log(`   • ${c.name} (${c.lat}, ${c.lng})`));

    const roads = await getAllRoads();
    console.log(`\n🛤️  Roads: ${roads.length}`);
    roads.slice(0, 5).forEach(r => 
      console.log(`   • ${r.from} ↔ ${r.to}: ${r.distance}km`)
    );
    if (roads.length > 5) console.log(`   ... +${roads.length - 5} more`);

    // Initialize GDS graphs
    const session = driver.session();
    try {
      console.log('\n⚙️  Initializing GDS...');
      await session.run(`
        MATCH ()-[r:ROAD]->()
        WHERE r.total_cost IS NULL
        SET r.total_cost = COALESCE(r.fuel_cost, 0) + COALESCE(r.toll_cost, 0)
      `);
      await ensureGraphExists(session, GRAPHS.distance, 'distance_km');
      await ensureGraphExists(session, GRAPHS.time, 'travel_time');
      await ensureGraphExists(session, GRAPHS.cost, 'total_cost');
      console.log('✅ GDS ready');
    } finally {
      await session.close();
    }

    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('   ✅ SERVER READY');
    console.log('═══════════════════════════════════════════════════════════════\n');
  } catch (err) {
    console.error('⚠️  Startup error:', err.message);
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down...');
  server.close();
  await driver.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  server.close();
  await driver.close();
  process.exit(0);
});
