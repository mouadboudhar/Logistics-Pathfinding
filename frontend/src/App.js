import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './App.css';

// React Icons
import { 
  FiTruck, FiNavigation, FiSearch, FiPlus, FiX, FiChevronRight, FiActivity,
  FiZap, FiTarget, FiFlag, FiSettings
} from 'react-icons/fi';
import { HiOutlineLocationMarker, HiOutlineChartBar } from 'react-icons/hi';
import { RiRouteLine, RiGasStationLine } from 'react-icons/ri';
import { BiTime, BiWallet, BiRuler } from 'react-icons/bi';
import { TbRoute, TbRoad, TbCoin } from 'react-icons/tb';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const API_BASE = 'http://localhost:3001/api';

// Custom marker icons
const createIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const startIcon = createIcon('green');
const endIcon = createIcon('red');
const waypointIcon = createIcon('violet');

// Component to fit map bounds
function FitBounds({ coordinates }) {
  const map = useMap();
  useEffect(() => {
    if (coordinates && coordinates.length > 0) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [coordinates, map]);
  return null;
}

function App() {
  const [cities, setCities] = useState([]);
  const [fromCity, setFromCity] = useState('Casablanca');
  const [toCity, setToCity] = useState('Tanger');
  const [optimizeBy, setOptimizeBy] = useState('distance');
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [multiStops, setMultiStops] = useState(['Casablanca', '', 'Tanger']);
  const [activeTab, setActiveTab] = useState('simple');
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState({
    fuelConsumptionPer100Km: 8,
    fuelPricePerLiter: 12,
    defaultSpeedKmh: 80,
  });

  // Fetch available cities
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const { data } = await axios.get(`${API_BASE}/cities`);
        setCities(data.cities || []);
      } catch (err) {
        console.error('Failed to fetch cities:', err);
      }
    };
    fetchCities();
  }, []);

  // Calculate route
  const calculateRoute = useCallback(async () => {
    setLoading(true);
    setError('');
    setRouteData(null);

    try {
      const endpoints = {
        distance: 'route/shortest',
        time: 'route/fastest',
        cost: 'route/cheapest',
      };
      
      const configParams = `&fuelConsumption=${config.fuelConsumptionPer100Km}&fuelPrice=${config.fuelPricePerLiter}&defaultSpeed=${config.defaultSpeedKmh}`;
      const { data } = await axios.get(
        `${API_BASE}/${endpoints[optimizeBy]}?from=${encodeURIComponent(fromCity)}&to=${encodeURIComponent(toCity)}${configParams}`
      );
      
      setRouteData(data);
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to calculate route';
      setError(message);
      if (err.response?.data?.availableCities) {
        setError(`${message}. Available: ${err.response.data.availableCities.join(', ')}`);
      }
    } finally {
      setLoading(false);
    }
  }, [fromCity, toCity, optimizeBy, config]);

  // Calculate multi-stop route
  const calculateMultiRoute = useCallback(async () => {
    const validStops = multiStops.filter(s => s.trim());
    if (validStops.length < 2) {
      setError('Please enter at least 2 stops');
      return;
    }

    setLoading(true);
    setError('');
    setRouteData(null);

    try {
      const { data } = await axios.post(`${API_BASE}/route/multi`, {
        stops: validStops,
        optimize: optimizeBy,
        config: {
          fuelConsumptionPer100Km: config.fuelConsumptionPer100Km,
          fuelPricePerLiter: config.fuelPricePerLiter,
          defaultSpeedKmh: config.defaultSpeedKmh,
        },
      });
      setRouteData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to calculate route');
    } finally {
      setLoading(false);
    }
  }, [multiStops, optimizeBy, config]);

  // Add/remove stops
  const addStop = () => setMultiStops([...multiStops.slice(0, -1), '', multiStops[multiStops.length - 1]]);
  const removeStop = (index) => setMultiStops(multiStops.filter((_, i) => i !== index));
  const updateStop = (index, value) => {
    const updated = [...multiStops];
    updated[index] = value;
    setMultiStops(updated);
  };

  const routeColors = {
    distance: '#3b82f6',
    time: '#10b981',
    cost: '#f59e0b',
  };

  const optimizeOptions = [
    { key: 'distance', label: 'Shortest', icon: <TbRoad />, description: 'Minimize distance' },
    { key: 'time', label: 'Fastest', icon: <FiZap />, description: 'Minimize time' },
    { key: 'cost', label: 'Cheapest', icon: <TbCoin />, description: 'Minimize cost' },
  ];

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-icon">
              <FiTruck />
            </div>
            <div className="logo-text">
              <h1>Smart Logistics</h1>
              <span>Route Optimizer</span>
            </div>
          </div>
        </div>

        <div className="sidebar-content">
          {/* Optimization Type */}
          <div className="section">
            <label className="section-label">
              <FiActivity size={14} />
              Optimization Mode
            </label>
            <div className="optimize-grid">
              {optimizeOptions.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setOptimizeBy(opt.key)}
                  className={`optimize-card ${optimizeBy === opt.key ? 'active' : ''} ${opt.key}`}
                >
                  <span className="optimize-icon">{opt.icon}</span>
                  <span className="optimize-label">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Fuel & Cost Settings */}
          <div className="section">
            <button 
              className="settings-toggle"
              onClick={() => setShowSettings(!showSettings)}
            >
              <FiSettings size={14} />
              <span>Fuel & Cost Settings</span>
              <FiChevronRight className={`toggle-arrow ${showSettings ? 'open' : ''}`} />
            </button>
            
            {showSettings && (
              <div className="settings-panel">
                <div className="settings-group">
                  <label className="settings-label">
                    <RiGasStationLine size={14} />
                    Fuel Consumption (L/100km)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    step="0.5"
                    value={config.fuelConsumptionPer100Km}
                    onChange={(e) => setConfig({ ...config, fuelConsumptionPer100Km: parseFloat(e.target.value) || 8 })}
                    className="settings-input"
                  />
                </div>
                
                <div className="settings-group">
                  <label className="settings-label">
                    <TbCoin size={14} />
                    Fuel Price (MAD/L)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    step="0.5"
                    value={config.fuelPricePerLiter}
                    onChange={(e) => setConfig({ ...config, fuelPricePerLiter: parseFloat(e.target.value) || 12 })}
                    className="settings-input"
                  />
                </div>
                
                <div className="settings-group">
                  <label className="settings-label">
                    <BiTime size={14} />
                    Default Speed (km/h)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="200"
                    step="5"
                    value={config.defaultSpeedKmh}
                    onChange={(e) => setConfig({ ...config, defaultSpeedKmh: parseFloat(e.target.value) || 80 })}
                    className="settings-input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Route Type Tabs */}
          <div className="section">
            <div className="tabs">
              <button 
                className={`tab ${activeTab === 'simple' ? 'active' : ''}`}
                onClick={() => setActiveTab('simple')}
              >
                <FiNavigation size={14} />
                Point to Point
              </button>
              <button 
                className={`tab ${activeTab === 'multi' ? 'active' : ''}`}
                onClick={() => setActiveTab('multi')}
              >
                <TbRoute size={14} />
                Multi-Stop
              </button>
            </div>
          </div>

          {/* Simple Route Form */}
          {activeTab === 'simple' && (
            <div className="section">
              <div className="route-form">
                <div className="form-group">
                  <label className="form-label">
                    <FiTarget size={14} />
                    Origin
                  </label>
                  <div className="select-wrapper origin">
                    <HiOutlineLocationMarker className="select-icon" />
                    <select
                      value={fromCity}
                      onChange={(e) => setFromCity(e.target.value)}
                      className="form-select"
                    >
                      {cities.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="route-connector">
                  <div className="connector-line"></div>
                  <div className="connector-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <FiFlag size={14} />
                    Destination
                  </label>
                  <div className="select-wrapper destination">
                    <HiOutlineLocationMarker className="select-icon" />
                    <select
                      value={toCity}
                      onChange={(e) => setToCity(e.target.value)}
                      className="form-select"
                    >
                      {cities.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  onClick={calculateRoute}
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? (
                    <span className="btn-loading">
                      <span className="spinner"></span>
                      Calculating...
                    </span>
                  ) : (
                    <>
                      <FiSearch size={16} />
                      Find Optimal Route
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Multi-Stop Form */}
          {activeTab === 'multi' && (
            <div className="section">
              <div className="route-form">
                <div className="stops-list">
                  {multiStops.map((stop, index) => (
                    <div key={index} className="stop-item">
                      <div className={`stop-marker ${index === 0 ? 'origin' : index === multiStops.length - 1 ? 'destination' : 'waypoint'}`}>
                        {index === 0 ? <FiTarget size={12} /> : index === multiStops.length - 1 ? <FiFlag size={12} /> : <span>{index}</span>}
                      </div>
                      <div className="select-wrapper">
                        <select
                          value={stop}
                          onChange={(e) => updateStop(index, e.target.value)}
                          className="form-select"
                        >
                          <option value="">Select stop {index + 1}</option>
                          {cities.map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                      {multiStops.length > 2 && index !== 0 && index !== multiStops.length - 1 && (
                        <button onClick={() => removeStop(index)} className="btn-remove">
                          <FiX size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                
                <button onClick={addStop} className="btn-secondary">
                  <FiPlus size={14} />
                  Add Stop
                </button>

                <button
                  onClick={calculateMultiRoute}
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? (
                    <span className="btn-loading">
                      <span className="spinner"></span>
                      Calculating...
                    </span>
                  ) : (
                    <>
                      <FiSearch size={16} />
                      Calculate Route
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="error-banner">
              <FiX size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Results */}
          {routeData && (
            <div className="results">
              <div className="results-header">
                <HiOutlineChartBar size={16} />
                <h3>Route Summary</h3>
              </div>
              
              {/* Route Path */}
              <div className="route-path">
                {routeData.route.path.map((city, i) => (
                  <span key={i} className="path-item">
                    {i > 0 && <FiChevronRight className="path-arrow" />}
                    <span className={`path-city ${i === 0 ? 'origin' : i === routeData.route.path.length - 1 ? 'destination' : ''}`}>
                      {city}
                    </span>
                  </span>
                ))}
              </div>

              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon distance">
                    <BiRuler />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{routeData.totals.distance_km}</span>
                    <span className="stat-label">km</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon time">
                    <BiTime />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{routeData.totals.time_hours}</span>
                    <span className="stat-label">hours</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon fuel">
                    <RiGasStationLine />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{routeData.totals.fuel_cost_mad}</span>
                    <span className="stat-label">MAD fuel</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon toll">
                    <TbCoin />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{routeData.totals.toll_cost_mad}</span>
                    <span className="stat-label">MAD tolls</span>
                  </div>
                </div>
              </div>

              {/* Total Cost */}
              <div className={`total-banner ${optimizeBy}`}>
                <div className="total-content">
                  <BiWallet size={20} />
                  <div>
                    <span className="total-label">Total Cost</span>
                    <span className="total-value">{routeData.totals.total_cost_mad} MAD</span>
                  </div>
                </div>
              </div>

              {/* Route Segments */}
              {routeData.route.segments && routeData.route.segments.length > 0 && (
                <div className="segments">
                  <div className="segments-header">
                    <RiRouteLine size={14} />
                    <span>Route Details</span>
                  </div>
                  <div className="segments-list">
                    {routeData.route.segments.map((seg, i) => (
                      <div key={i} className="segment">
                        <div className="segment-route">
                          <span className="segment-from">{seg.from}</span>
                          <FiChevronRight size={12} />
                          <span className="segment-to">{seg.to}</span>
                        </div>
                        <div className="segment-meta">
                          <span><BiRuler size={12} /> {seg.distance} km</span>
                          <span><BiTime size={12} /> {seg.travelTime} min</span>
                          {seg.roadType && <span className="segment-badge">{seg.roadType}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          <span>Powered by Neo4j GDS</span>
        </div>
      </aside>

      {/* Map Container */}
      <main className="map-container">
        <MapContainer 
          center={[32.0, -6.0]} 
          zoom={6} 
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          {/* Route polyline */}
          {routeData && routeData.route.coordinates && (
            <>
              <Polyline
                positions={routeData.route.coordinates}
                color={routeColors[optimizeBy]}
                weight={4}
                opacity={0.9}
              />
              <FitBounds coordinates={routeData.route.coordinates} />
              
              {/* Markers */}
              {routeData.route.coordinates.map((coord, idx) => {
                const isStart = idx === 0;
                const isEnd = idx === routeData.route.coordinates.length - 1;
                const cityName = routeData.route.path[idx];
                
                return (
                  <Marker
                    key={`${coord[0]}-${coord[1]}-${idx}`}
                    position={coord}
                    icon={isStart ? startIcon : isEnd ? endIcon : waypointIcon}
                  >
                    <Popup>
                      <div className="map-popup">
                        <strong>{cityName}</strong>
                        <span>{isStart ? 'Origin' : isEnd ? 'Destination' : 'Waypoint'}</span>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </>
          )}

          {/* Show all cities when no route */}
          {!routeData && cities.map((city) => (
            <Marker
              key={city.name}
              position={[city.lat, city.lng]}
            >
              <Popup>
                <div className="map-popup">
                  <strong>{city.name}</strong>
                  <span>
                    {city.isPort && 'Port '}
                    {city.isAirport && 'Airport'}
                    {!city.isPort && !city.isAirport && 'City'}
                  </span>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Map Legend */}
        <div className="map-legend">
          <div className="legend-item">
            <span className="legend-color origin"></span>
            <span>Origin</span>
          </div>
          <div className="legend-item">
            <span className="legend-color destination"></span>
            <span>Destination</span>
          </div>
          <div className="legend-item">
            <span className="legend-color waypoint"></span>
            <span>Waypoint</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
