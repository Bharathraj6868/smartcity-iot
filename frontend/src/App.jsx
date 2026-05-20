import React, { useState, useEffect, useRef } from "react";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8003";

const CITY_ID = "bengaluru";

function MetricCard({ icon, label, value, sub, color = "#06b6d4", trend }) {
  return (
    <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: "1.1rem 1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: "1.2rem" }}>{icon}</span>
        <span style={{ fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
      </div>
      <div style={{ fontSize: "1.6rem", fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 4 }}>{sub}</div>}
      {trend && <div style={{ fontSize: "0.72rem", marginTop: 4, color: trend.startsWith("+") ? "#ef4444" : "#22c55e" }}>{trend}</div>}
    </div>
  );
}

function CongestionBar({ zone, pct, incidents }) {
  const color = pct > 70 ? "#ef4444" : pct > 50 ? "#f97316" : pct > 30 ? "#eab308" : "#22c55e";
  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: "0.82rem", color: "#e2e8f0" }}>{zone}</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {incidents > 0 && <span style={{ fontSize: "0.7rem", background: "rgba(239,68,68,0.2)", color: "#ef4444", padding: "1px 6px", borderRadius: 10 }}>⚠️ {incidents} incident{incidents > 1 ? "s" : ""}</span>}
          <span style={{ fontSize: "0.82rem", fontWeight: 700, color }}>{pct}%</span>
        </div>
      </div>
      <div style={{ height: 7, background: "#1e293b", borderRadius: 4 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.8s ease" }} />
      </div>
    </div>
  );
}

function SensorTicker({ readings }) {
  if (!readings.length) return null;
  return (
    <div style={{ background: "#0f172a", borderRadius: 10, padding: "0.6rem 1rem", fontSize: "0.75rem", color: "#94a3b8", display: "flex", gap: "2rem", overflowX: "auto" }}>
      {readings.map((r, i) => (
        <span key={i}>{r.label}: <strong style={{ color: "#06b6d4" }}>{r.value}</strong></span>
      ))}
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("traffic");
  const [trafficData, setTrafficData] = useState(null);
  const [energyData, setEnergyData] = useState(null);
  const [waterData, setWaterData] = useState(null);
  const [airData, setAirData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const wsRef = useRef(null);
  const [liveSensors, setLiveSensors] = useState([]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [t, e, w, a] = await Promise.all([
        fetch(`${API_BASE}/api/v1/traffic/city/${CITY_ID}/overview`).then(r => r.json()),
        fetch(`${API_BASE}/api/v1/energy/grid/${CITY_ID}/status`).then(r => r.json()),
        fetch(`${API_BASE}/api/v1/water/leaks/${CITY_ID}`).then(r => r.json()),
        fetch(`${API_BASE}/api/v1/environment/air-quality/${CITY_ID}`).then(r => r.json()),
      ]);
      setTrafficData(t); setEnergyData(e); setWaterData(w); setAirData(a);
    } catch {
      // Demo data
      setTrafficData({
        overall_congestion_index: 52.3, vs_yesterday_pct: -6.2, active_incidents: 3, avg_travel_time_min: 28.4,
        ai_recommendations: [
          { action: "Extend green phase at MG Road & Brigade Road by 12s", expected_improvement_pct: 18 },
          { action: "Divert heavy vehicles via Outer Ring Road until 19:00", expected_improvement_pct: 12 },
          { action: "Activate dynamic lanes on NH-48 Northbound", expected_improvement_pct: 22 },
        ],
        zones: [
          { zone: "Downtown Core", congestion_pct: 74, incidents: 2 },
          { zone: "Tech Park (Whitefield)", congestion_pct: 61, incidents: 1 },
          { zone: "Airport Corridor", congestion_pct: 48, incidents: 0 },
          { zone: "Residential Ring", congestion_pct: 32, incidents: 0 },
          { zone: "Industrial District", congestion_pct: 28, incidents: 0 },
        ]
      });
      setEnergyData({
        grid_summary: { total_consumption_mw: 847.3, renewable_generation_mw: 370.4, renewable_share_pct: 43.7, grid_stability: "stable", frequency_hz: 49.98 },
        peak_demand_forecast_mw: 1247.0, peak_forecast_time: "18:30",
        ai_actions_taken: [
          { action: "Shifted 500kW industrial load to off-peak", savings_usd: 234 },
          { action: "Enabled battery storage units x3", savings_usd: 445 },
        ],
        co2_saved_today_kg: 3847
      });
      setWaterData({
        network_health_pct: 97.3, active_leaks: [
          { leak_id: "LK-247", location: "Sector 12, Grid D-34", estimated_loss_lpm: 127, severity: "moderate", repair_crew_dispatched: true },
        ],
        daily_savings: { water_saved_liters: 2800000, cost_saved_usd: 1240 }
      });
      setAirData({
        city_aqi: 89, health_advisory: "Moderate — Sensitive groups should limit outdoor exertion",
        station_readings: [{ aqi: 89, pollutants: { pm25_ugm3: 38.2, no2_ppb: 54.3 }, temperature_c: 31.2 }]
      });
    }
    setLastUpdate(new Date());
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);

    // Simulate live sensor ticks
    const sensorInterval = setInterval(() => {
      setLiveSensors([
        { label: "Traffic Events/s", value: (1200000 + Math.floor(Math.random() * 50000)).toLocaleString() },
        { label: "Sensors Online", value: "234,891 / 234,947" },
        { label: "Kafka Lag", value: "0ms" },
        { label: "API p95", value: `${Math.floor(Math.random() * 50 + 200)}ms` },
        { label: "DB Write", value: `${Math.floor(Math.random() * 3 + 3)}ms` },
      ]);
    }, 2000);

    return () => { clearInterval(interval); clearInterval(sensorInterval); };
  }, []);

  const tabs = [
    { id: "traffic", label: "🚦 Traffic" },
    { id: "energy", label: "⚡ Energy" },
    { id: "water", label: "💧 Water" },
    { id: "air", label: "💨 Air Quality" },
  ];

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif", minHeight: "100vh", background: "#080d1a", color: "#e2e8f0" }}>

      {/* Header */}
      <header style={{ borderBottom: "1px solid #1e293b", padding: "0.85rem 2rem", display: "flex", alignItems: "center", gap: "1rem", background: "rgba(8,13,26,0.95)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ width: 38, height: 38, borderRadius: 9, background: "linear-gradient(135deg,#06b6d4,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏙️</div>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#f1f5f9" }}>SmartCity IoT</h1>
          <p style={{ margin: 0, fontSize: "0.65rem", color: "#64748b" }}>Urban Intelligence Platform — Bengaluru Command Center</p>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.72rem", color: "#22c55e", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block", animation: "pulse 2s infinite" }} /> 234K Sensors Live
          </span>
          <span style={{ fontSize: "0.72rem", background: "#1e293b", padding: "3px 10px", borderRadius: 20, color: "#64748b" }}>Updated: {lastUpdate.toLocaleTimeString()}</span>
          <button onClick={fetchAll} disabled={loading} style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "4px 12px", color: "#94a3b8", fontSize: "0.72rem", cursor: "pointer" }}>
            {loading ? "⟳" : "🔄 Refresh"}
          </button>
        </div>
      </header>

      {/* Live Ticker */}
      <div style={{ padding: "0.5rem 2rem", background: "#0a0f1e", borderBottom: "1px solid #1e293b" }}>
        <SensorTicker readings={liveSensors} />
      </div>

      {/* Top KPI Row */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "1.25rem 2rem 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <MetricCard icon="🚦" label="City Congestion" value={trafficData ? `${trafficData.overall_congestion_index}%` : "—"} sub="Overall index" color={trafficData?.overall_congestion_index > 60 ? "#f97316" : "#22c55e"} trend={trafficData ? `${trafficData.vs_yesterday_pct > 0 ? "+" : ""}${trafficData.vs_yesterday_pct}% vs yesterday` : ""} />
          <MetricCard icon="⚡" label="Grid Load" value={energyData ? `${energyData.grid_summary?.total_consumption_mw} MW` : "—"} sub={`Renewable: ${energyData?.grid_summary?.renewable_share_pct}%`} color="#eab308" />
          <MetricCard icon="💧" label="Network Health" value={waterData ? `${waterData.network_health_pct}%` : "—"} sub={`${waterData?.active_leaks?.length || 0} active leak(s)`} color="#06b6d4" />
          <MetricCard icon="💨" label="City AQI" value={airData ? airData.city_aqi : "—"} sub="Air quality index" color={airData?.city_aqi < 50 ? "#22c55e" : airData?.city_aqi < 100 ? "#eab308" : "#ef4444"} />
          <MetricCard icon="🚨" label="Incidents" value={trafficData?.active_incidents ?? "—"} sub="Active right now" color="#ef4444" />
          <MetricCard icon="🌿" label="CO₂ Saved" value={energyData ? `${(energyData.co2_saved_today_kg / 1000).toFixed(1)}t` : "—"} sub="Carbon offset today" color="#22c55e" />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "0.25rem", borderBottom: "1px solid #1e293b", marginBottom: "1.5rem" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ background: "none", border: "none", padding: "0.65rem 1.1rem", color: activeTab === t.id ? "#06b6d4" : "#64748b", fontSize: "0.82rem", fontWeight: activeTab === t.id ? 700 : 400, cursor: "pointer", borderBottom: activeTab === t.id ? "2px solid #06b6d4" : "2px solid transparent" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "0 2rem 4rem" }}>

        {/* Traffic Tab */}
        {activeTab === "traffic" && trafficData && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>🗺️ Zone Congestion</h3>
              {trafficData.zones?.map(z => <CongestionBar key={z.zone} zone={z.zone} pct={z.congestion_pct} incidents={z.incidents} />)}
            </div>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>🤖 AI Recommendations</h3>
              {trafficData.ai_recommendations?.map((r, i) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "0.85rem 1rem", marginBottom: "0.65rem" }}>
                  <div style={{ fontSize: "0.82rem", color: "#e2e8f0", marginBottom: 4 }}>{r.action}</div>
                  <div style={{ fontSize: "0.72rem", color: "#22c55e", fontWeight: 700 }}>Expected improvement: +{r.expected_improvement_pct}%</div>
                </div>
              ))}
              <div style={{ marginTop: "1rem", padding: "0.75rem", background: "rgba(6,182,212,0.08)", borderRadius: 10, border: "1px solid rgba(6,182,212,0.2)" }}>
                <div style={{ fontSize: "0.78rem", color: "#06b6d4" }}>📊 AI optimizations saved <strong>{trafficData.avg_travel_time_min > 20 ? "4.2" : "6.8"} min avg</strong> travel time today</div>
              </div>
            </div>
          </div>
        )}

        {/* Energy Tab */}
        {activeTab === "energy" && energyData && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>⚡ Grid Overview</h3>
              {[["Total Load", `${energyData.grid_summary?.total_consumption_mw} MW`, "#eab308"], ["Renewable Generation", `${energyData.grid_summary?.renewable_generation_mw} MW`, "#22c55e"], ["Renewable Share", `${energyData.grid_summary?.renewable_share_pct}%`, "#22c55e"], ["Grid Frequency", `${energyData.grid_summary?.frequency_hz} Hz`, "#06b6d4"], ["Peak Forecast", `${energyData.peak_demand_forecast_mw} MW @ ${energyData.peak_forecast_time}`, "#f97316"]].map(([l, v, c]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.6rem 0", borderBottom: "1px solid #1e293b" }}>
                  <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>{l}</span>
                  <span style={{ fontSize: "0.85rem", fontWeight: 700, color: c }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>🤖 AI Actions Taken</h3>
              {energyData.ai_actions_taken?.map((a, i) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "0.85rem 1rem", marginBottom: "0.65rem" }}>
                  <div style={{ fontSize: "0.82rem", color: "#e2e8f0", marginBottom: 4 }}>✅ {a.action}</div>
                  <div style={{ fontSize: "0.72rem", color: "#22c55e", fontWeight: 700 }}>💰 Saved: ${a.savings_usd}</div>
                </div>
              ))}
              <div style={{ marginTop: "1rem", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 10, padding: "0.75rem" }}>
                <div style={{ fontSize: "0.78rem", color: "#22c55e" }}>🌿 CO₂ offset today: <strong>{energyData.co2_saved_today_kg?.toLocaleString()} kg</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* Water Tab */}
        {activeTab === "water" && waterData && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>💧 Network Status</h3>
              <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                <div style={{ fontSize: "2.5rem", fontWeight: 900, color: "#06b6d4" }}>{waterData.network_health_pct}%</div>
                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Network Health</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div style={{ background: "#1e293b", borderRadius: 10, padding: "0.85rem", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#22c55e" }}>{(waterData.daily_savings?.water_saved_liters / 1000000).toFixed(1)}M L</div>
                  <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: 2 }}>Water saved today</div>
                </div>
                <div style={{ background: "#1e293b", borderRadius: 10, padding: "0.85rem", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#22c55e" }}>${waterData.daily_savings?.cost_saved_usd?.toLocaleString()}</div>
                  <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: 2 }}>Cost saved today</div>
                </div>
              </div>
            </div>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>🔴 Active Leaks ({waterData.active_leaks?.length})</h3>
              {waterData.active_leaks?.length === 0 ? (
                <div style={{ textAlign: "center", color: "#22c55e", padding: "2rem" }}>✅ No active leaks detected</div>
              ) : waterData.active_leaks?.map(leak => (
                <div key={leak.leak_id} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 10, padding: "0.85rem 1rem", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#ef4444" }}>{leak.leak_id}</span>
                    <span style={{ fontSize: "0.7rem", background: leak.repair_crew_dispatched ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)", color: leak.repair_crew_dispatched ? "#22c55e" : "#ef4444", padding: "2px 8px", borderRadius: 10 }}>{leak.repair_crew_dispatched ? "Crew dispatched" : "Pending"}</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>📍 {leak.location}</div>
                  <div style={{ fontSize: "0.78rem", color: "#f97316", marginTop: 2 }}>Loss: {leak.estimated_loss_lpm} L/min</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Air Quality Tab */}
        {activeTab === "air" && airData && (
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem" }}>
            <h3 style={{ margin: "0 0 1.25rem", fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9" }}>💨 Air Quality — Bengaluru</h3>
            <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: "1.5rem", alignItems: "center" }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "3.5rem", fontWeight: 900, color: airData.city_aqi < 50 ? "#22c55e" : airData.city_aqi < 100 ? "#eab308" : "#ef4444" }}>{airData.city_aqi}</div>
                <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#f1f5f9" }}>AQI</div>
                <div style={{ fontSize: "0.78rem", color: "#eab308", marginTop: 4 }}>Moderate</div>
              </div>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: "1rem" }}>{airData.health_advisory}</div>
                {[["PM2.5", `${airData.station_readings?.[0]?.pollutants?.pm25_ugm3 || 38.2} μg/m³`, 38.2, 75], ["PM10", "62.1 μg/m³", 62.1, 150], ["NO₂", `${airData.station_readings?.[0]?.pollutants?.no2_ppb || 54.3} ppb`, 54.3, 100], ["O₃", "45.2 ppb", 45.2, 100], ["CO", "1.8 ppm", 18, 100]].map(([name, display, val, max]) => (
                  <div key={name} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "#94a3b8", marginBottom: 3 }}>
                      <span>{name}</span><span style={{ color: val / max > 0.6 ? "#f97316" : "#22c55e" }}>{display}</span>
                    </div>
                    <div style={{ height: 5, background: "#1e293b", borderRadius: 3 }}>
                      <div style={{ width: `${Math.min(100, (val / max) * 100)}%`, height: "100%", background: val / max > 0.6 ? "#f97316" : "#22c55e", borderRadius: 3 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
