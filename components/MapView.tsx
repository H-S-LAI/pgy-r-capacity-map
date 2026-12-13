"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

export type Point = { slug: string; href: string; name: string; coord: [number, number]; n: number; color: string; hollow: boolean; lines: string[] };

export default function MapView({ points }: { points: Point[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const m = L.map(el.current!).setView([23.7, 120.95], 8);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    layer.current!.clearLayers();
    // 大的先畫,小點才不會被蓋住
    for (const p of [...points].sort((a, b) => b.n - a.n)) {
      const box = document.createElement("div");
      const title = box.appendChild(document.createElement("strong"));
      title.textContent = p.name;
      for (const line of p.lines) box.appendChild(document.createElement("div")).textContent = line;
      const link = box.appendChild(document.createElement("a"));
      link.href = p.href;
      link.textContent = p.href.startsWith("/hospital/") ? "看醫院頁" : "看科別頁";
      L.circleMarker(p.coord, {
        radius: 4 + Math.sqrt(p.n) * 1.2, color: p.hollow ? p.color : "#fff", weight: 2,
        fillColor: p.color, fillOpacity: p.hollow ? 0 : 0.85,
      }).bindPopup(box).addTo(layer.current!);
    }
  }, [points]);

  // 只在點位集合改變時重新框景,換科別不動視角
  const ids = points.map((p) => p.slug).join();
  useEffect(() => {
    map.current!.invalidateSize(); // 容器尺寸在掛載後才確定,不先更新會框錯範圍
    if (points.length) map.current!.fitBounds(L.latLngBounds(points.map((p) => p.coord)), { padding: [24, 24], maxZoom: 13 });
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="map" />;
}
