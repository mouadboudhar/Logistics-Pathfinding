# 🚚 Smart Logistics Route Optimizer

A production-grade logistics route optimization system for Morocco's road network, powered by **Neo4j Graph Database** and **Graph Data Science (GDS)** algorithms.

![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![React](https://img.shields.io/badge/React-18-blue)
![Neo4j](https://img.shields.io/badge/Neo4j-5+-brightgreen)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Installation Guide](#-installation-guide)
  - [Step 1: Neo4j Database Setup](#step-1-neo4j-database-setup)
  - [Step 2: Load Graph Data](#step-2-load-graph-data)
  - [Step 3: Backend Setup](#step-3-backend-setup)
  - [Step 4: Frontend Setup](#step-4-frontend-setup)
- [Usage Guide](#-usage-guide)
- [API Reference](#-api-reference)
- [Configuration](#-configuration)
- [Project Structure](#-project-structure)
- [Troubleshooting](#-troubleshooting)

---

## 🎯 Overview

Smart Logistics Route Optimizer is a full-stack web application that calculates optimal routes between Moroccan cities. It uses Neo4j's Graph Data Science library to run Dijkstra's algorithm for finding:

- **Shortest routes** (minimize distance)
- **Fastest routes** (minimize travel time)
- **Cheapest routes** (minimize fuel + toll costs)

The system also supports **multi-stop route planning** and allows users to customize fuel consumption parameters.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🗺️ **Interactive Map** | Visualize routes on a dark-themed Leaflet map |
| 📍 **Point-to-Point Routing** | Find optimal routes between two cities |
| 🛣️ **Multi-Stop Routes** | Plan routes with multiple waypoints |
| ⚡ **Three Optimization Modes** | Optimize by distance, time, or cost |
| ⚙️ **Custom Fuel Settings** | Configure fuel consumption, price, and speed |
| 📊 **Route Statistics** | View distance, time, fuel cost, and toll details |
| 🔄 **Real-time Calculation** | Instant route computation using GDS algorithms |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│  React 18 + Leaflet Map (Port 3000)                             │
│  ─────────────────────────────────────────                      │
│  • City selection (Origin/Destination)                          │
│  • Multi-stop route planning                                    │
│  • Optimization mode selection (Distance/Time/Cost)             │
│  • Customizable fuel & cost settings                            │
│  • Interactive route visualization                              │
└─────────────────────────┬───────────────────────────────────────┘
                          │ HTTP REST API
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND                                  │
│  Express.js Server (Port 3001)                                  │
│  ─────────────────────────────────────────                      │
│  • RESTful API endpoints                                        │
│  • Dynamic fuel cost calculation                                │
│  • GDS graph projection management                              │
│  • Dijkstra shortest path execution                             │
└─────────────────────────┬───────────────────────────────────────┘
                          │ Bolt Protocol (Port 7687)
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                         NEO4J DATABASE                           │
│  Graph Data Model + GDS Library                                 │
│  ─────────────────────────────────────────                      │
│  • City nodes with coordinates & metadata                       │
│  • ROAD relationships with distance, time, costs                │
│  • GDS graph projections for each optimization type             │
│  • Dijkstra algorithm execution                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

| Software | Version | Download Link |
|----------|---------|---------------|
| **Node.js** | 18.x or higher | [nodejs.org](https://nodejs.org/) |
| **npm** | 9.x or higher | Comes with Node.js |
| **Neo4j Desktop** | 5.x | [neo4j.com/download](https://neo4j.com/download/) |
| **Neo4j GDS Plugin** | 2.x | Installed via Neo4j Desktop |

### Alternative: Docker Setup
```bash
# If you prefer Docker over Neo4j Desktop
docker --version  # Docker 20.x or higher
```

---

## 🚀 Installation Guide

### Step 1: Neo4j Database Setup

#### Option A: Using Neo4j Desktop (Recommended)

1. **Download and install** [Neo4j Desktop](https://neo4j.com/download/)

2. **Create a new project** and add a local DBMS:
   - Click `New` → `Create project`
   - Click `Add` → `Local DBMS`
   - Set a password (e.g., `123456789`)
   - Select Neo4j version **5.x**
   - Click `Create`

3. **Install the GDS Plugin**:
   - Click on your DBMS
   - Go to the `Plugins` tab
   - Find **Graph Data Science Library** and click `Install`

4. **Start the database**:
   - Click the `Start` button on your DBMS
   - Wait for the status to show `Running`

5. **Open Neo4j Browser**:
   - Click `Open` → `Neo4j Browser`
   - Or navigate to http://localhost:7474

#### Option B: Using Docker

```bash
# Run Neo4j with GDS plugin
docker run -d \
  --name neo4j-logistics \
  -p 7474:7474 \
  -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/123456789 \
  -e NEO4J_PLUGINS='["graph-data-science"]' \
  -e NEO4J_dbms_security_procedures_unrestricted=gds.* \
  neo4j:5

# Verify container is running
docker ps

# Access Neo4j Browser at http://localhost:7474
```

---

### Step 2: Load Graph Data

Open **Neo4j Browser** (http://localhost:7474) and execute the Cypher scripts in the following order:

#### 2.1 Create Schema (Constraints & Indexes)

Copy and paste the contents of `neo4j/01_schema.cypher`:

```cypher
// Create unique constraint on City name
CREATE CONSTRAINT city_name_unique IF NOT EXISTS
FOR (c:City) REQUIRE c.name IS UNIQUE;

// Create index for coordinates
CREATE INDEX city_coords IF NOT EXISTS FOR (c:City) ON (c.lat, c.lng);
```

#### 2.2 Create City Nodes

Copy and paste the contents of `neo4j/02_morocco_cities.cypher` to create all Moroccan city nodes with their coordinates, population, and facilities (ports, airports).

#### 2.3 Create Road Network

Copy and paste the contents of `neo4j/03_road_network.cypher` to create ROAD relationships between cities with:
- `distance_km` - Distance in kilometers
- `travel_time` - Travel time in minutes
- `fuel_cost` - Fuel cost in MAD
- `toll_cost` - Toll cost in MAD
- `road_type` - Highway, National, Regional
- `road_name` - Official road name (A1, N1, etc.)

#### 2.4 Verify Data Load

Run this query to verify the data:

```cypher
// Count cities and roads
MATCH (c:City) 
WITH count(c) AS cities
MATCH ()-[r:ROAD]->()
RETURN cities, count(r)/2 AS roads
```

Expected output: ~20+ cities and ~40+ road connections.

> **Note:** GDS graph projections are created automatically by the backend on startup. You don't need to run `04_gds_projections.cypher` manually.

---

### Step 3: Backend Setup

1. **Open a terminal** and navigate to the backend folder:

```bash
cd backend
```

2. **Install dependencies**:

```bash
npm install
```

3. **Configure environment** (optional):

Create a `.env` file for custom configuration:

```env
# Neo4j Connection
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=123456789

# Server Port
PORT=3001
```

4. **Start the backend server**:

```bash
npm start
# or
node server.js
```

5. **Verify the server is running**:

You should see output like:
```
═══════════════════════════════════════════════════════════════
   🚚 SMART LOGISTICS ROUTE OPTIMIZER
═══════════════════════════════════════════════════════════════

🚀 Server: http://localhost:3001

📡 Endpoints:
   GET  /api/health              - Health check
   GET  /api/cities              - List all cities
   GET  /api/roads               - List all roads
   GET  /api/route/shortest      - Shortest distance
   GET  /api/route/fastest       - Fastest time
   GET  /api/route/cheapest      - Cheapest cost
   POST /api/route/multi         - Multi-stop route

✅ Connected to Neo4j at bolt://localhost:7687
📍 Cities: 20+
🛤️  Roads: 40+
⚙️  Initializing GDS...
✅ GDS ready

═══════════════════════════════════════════════════════════════
   ✅ SERVER READY
═══════════════════════════════════════════════════════════════
```

---

### Step 4: Frontend Setup

1. **Open a new terminal** and navigate to the frontend folder:

```bash
cd frontend
```

2. **Install dependencies**:

```bash
npm install
```

3. **Start the development server**:

```bash
npm start
```

4. **Access the application**:

The app will automatically open in your browser at:
```
http://localhost:3000
```

---

## 📖 Usage Guide

### Basic Route Planning

1. **Select Optimization Mode**:
   - **Shortest** - Minimizes total distance (km)
   - **Fastest** - Minimizes travel time (minutes)
   - **Cheapest** - Minimizes total cost (fuel + tolls)

2. **Choose Origin and Destination**:
   - Select your starting city from the "Origin" dropdown
   - Select your destination from the "Destination" dropdown

3. **Click "Find Optimal Route"**:
   - The route will be calculated and displayed on the map
   - Route statistics will appear below

### Multi-Stop Routes

1. Click the **"Multi-Stop"** tab
2. Add waypoints using the **"Add Stop"** button
3. Select cities for each stop
4. Click **"Calculate Route"**

### Custom Fuel Settings

1. Click **"Fuel & Cost Settings"** to expand the panel
2. Adjust the following parameters:
   - **Fuel Consumption** (L/100km) - Default: 8
   - **Fuel Price** (MAD/L) - Default: 12
   - **Default Speed** (km/h) - Default: 80
3. Calculate a new route to see updated costs

---

## 📡 API Reference

### Health Check
```http
GET /api/health
```
Returns server status and configuration.

### List Cities
```http
GET /api/cities
```
Returns all available cities with coordinates.

### List Roads
```http
GET /api/roads
```
Returns all road connections with details.

### Shortest Route
```http
GET /api/route/shortest?from=Casablanca&to=Tanger&fuelConsumption=8&fuelPrice=12&defaultSpeed=80
```

### Fastest Route
```http
GET /api/route/fastest?from=Casablanca&to=Tanger
```

### Cheapest Route
```http
GET /api/route/cheapest?from=Casablanca&to=Tanger
```

### Multi-Stop Route
```http
POST /api/route/multi
Content-Type: application/json

{
  "stops": ["Casablanca", "Rabat", "Fes", "Tanger"],
  "optimize": "distance",
  "config": {
    "fuelConsumptionPer100Km": 8,
    "fuelPricePerLiter": 12,
    "defaultSpeedKmh": 80
  }
}
```

---

## ⚙️ Configuration

### Default Fuel Configuration

| Parameter | Default Value | Description |
|-----------|---------------|-------------|
| `fuelConsumptionPer100Km` | 8 | Liters of fuel per 100 km |
| `fuelPricePerLiter` | 12 | Price in MAD per liter |
| `defaultSpeedKmh` | 80 | Default driving speed |

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEO4J_URI` | `bolt://localhost:7687` | Neo4j connection URI |
| `NEO4J_USER` | `neo4j` | Neo4j username |
| `NEO4J_PASSWORD` | `neo4j` | Neo4j password |
| `PORT` | `3001` | Backend server port |

---

## 📁 Project Structure

```
Smart-Logistics-Route-Optimizer/
├── backend/
│   ├── server.js          # Express server with all API endpoints
│   ├── package.json       # Backend dependencies
│   └── .env               # Environment configuration (optional)
│
├── frontend/
│   ├── public/
│   │   └── index.html     # HTML template
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Styles
│   │   └── index.js       # React entry point
│   └── package.json       # Frontend dependencies
│
├── neo4j/
│   ├── 01_schema.cypher           # Database constraints & indexes
│   ├── 02_morocco_cities.cypher   # City node creation
│   ├── 03_road_network.cypher     # Road relationship creation
│   ├── 04_gds_projections.cypher  # GDS graph projections
│   ├── 05_sample_queries.cypher   # Example Cypher queries
│   └── 06_osm_import_guide.cypher # OpenStreetMap import guide
│
└── README.md              # This file
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. "Cannot connect to Neo4j"

**Symptoms:** Backend shows connection error on startup.

**Solutions:**
- Ensure Neo4j is running (check Neo4j Desktop or `docker ps`)
- Verify the connection URI: `bolt://localhost:7687`
- Check username/password in `.env` file
- Make sure the Bolt port (7687) is not blocked

#### 2. "GDS procedure not found"

**Symptoms:** Error when calculating routes.

**Solutions:**
- Install the GDS plugin in Neo4j Desktop
- For Docker, ensure `NEO4J_PLUGINS='["graph-data-science"]'` is set
- Restart Neo4j after installing the plugin

#### 3. "No path found between cities"

**Symptoms:** Route calculation returns no results.

**Solutions:**
- Verify cities exist: `MATCH (c:City) RETURN c.name`
- Check road connections: `MATCH ()-[r:ROAD]->() RETURN count(r)`
- Re-run the Cypher scripts in `neo4j/` folder

#### 4. "CORS error" in browser

**Symptoms:** Frontend cannot communicate with backend.

**Solutions:**
- Ensure backend is running on port 3001
- Check that CORS is enabled (it is by default)
- Verify `API_BASE` in frontend matches backend URL

#### 5. Frontend shows "Failed to fetch cities"

**Symptoms:** City dropdown is empty.

**Solutions:**
- Check if backend is running
- Open http://localhost:3001/api/cities in browser
- Look for errors in backend console

### Reset Everything

If you need to start fresh:

```cypher
// In Neo4j Browser - DELETE ALL DATA
MATCH (n) DETACH DELETE n;
```

Then re-run all Cypher scripts in order.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Leaflet, Axios, React Icons |
| **Backend** | Node.js, Express.js 5 |
| **Database** | Neo4j 5, Graph Data Science Library |
| **Algorithms** | Dijkstra's Shortest Path |
| **Map Tiles** | CartoDB Dark Matter |

---

## 📄 License

This project is licensed under the MIT License.

---

## 🙏 Acknowledgments

- [Neo4j](https://neo4j.com/) for the graph database and GDS library
- [OpenStreetMap](https://www.openstreetmap.org/) for geographic data
- [Leaflet](https://leafletjs.com/) for interactive maps
- [CartoDB](https://carto.com/) for map tiles

---

**Made with ❤️ for logistics optimization**
