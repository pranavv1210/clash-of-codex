"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, X } from "lucide-react";

type ActivityEvent = {
  id: string;
  event_type: string;
  details: Record<string, unknown>;
  created_at: string;
  mission_id: string;
  mission_title: string;
  mission_status: string;
};

export default function KingdomActivityDrawer({ open, repositoryId, onClose }: { open: boolean; repositoryId: string; onClose: () => void }) {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!repositoryId) return;
    setLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/activity", { cache: "no-store" });
      const data = await response.json() as { events?: ActivityEvent[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Kingdom activity is unavailable.");
      setEvents(data.events || []);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load kingdom activity.");
    } finally {
      setLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    if (!open) return;
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(interval);
  }, [open, load]);

  return (
    <aside className={`city-drawer city-drawer-activity ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="city-drawer-head">
        <div><span className="label">PERSISTED MISSION EVENT LOG</span><h2>Royal Dispatch &amp; Alerts</h2></div>
        <button className="city-drawer-close" type="button" onClick={onClose} aria-label="Close Kingdom Activity"><X size={16}/></button>
      </div>
      <p className="city-building-intro">A chronological record of events stored by the mission system. This feed refreshes while open.</p>
      <div className="city-mission-list-head"><span>RECENT EVENTS · {events.length}</span><button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={12}/>{loading ? "Refreshing…" : "Refresh"}</button></div>
      {error && <p className="city-mission-error" role="alert">{error}</p>}
      <div className="city-activity-timeline">
        {events.map((event) => (
          <article className="city-activity-entry" key={event.id}>
            <span className="city-activity-node"><Activity size={12}/></span>
            <div><header><strong>{event.event_type.replaceAll(".", " ").replaceAll("_", " ")}</strong><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time></header>
              <p>{event.mission_title}</p>
              <small>Mission state: {event.mission_status}</small>
              {Object.keys(event.details || {}).length > 0 && <code>{JSON.stringify(event.details)}</code>}
            </div>
          </article>
        ))}
        {!loading && events.length === 0 && !error && <p className="city-mission-empty">No mission events have been recorded for this kingdom yet.</p>}
        {loading && events.length === 0 && <p className="city-mission-empty">Loading persisted kingdom events…</p>}
      </div>
      <p className="city-mission-disclaimer">Only mission events persisted by the backend appear here. Ambient world animations are not represented as execution events.</p>
    </aside>
  );
}
