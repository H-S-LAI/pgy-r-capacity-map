"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

export type Point = { slug: string; href: string; name: string; coord: [number, number]; n: number; color: string; hollow: boolean; lines: string[] };

export default function MapView({ points, highlight, onShare }: { points: Point[]; highlight?: string | null; onShare?: (slug: string) => void }) {
  const share = useRef(onShare);
  share.current = onShare;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, { m: L.CircleMarker; r: number; weight: number; color: string }>());

  useEffect(() => {
    const m = L.map(el.current!).setView([23.7, 120.95], 8);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    return () => { m.remove(); map.current = null; };
  }, []);

  // 父元件每次重繪都會給新陣列,用內容比對,滑過列表時才不會整批重畫圓點
  const sig = JSON.stringify(points);
  useEffect(() => {
    layer.current!.clearLayers();
    markers.current.clear();
    // 電腦(有滑鼠)才加滑過提示;手機維持點一下開彈出視窗
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    // 大的先畫,小點才不會被蓋住
    for (const p of [...points].sort((a, b) => b.n - a.n)) {
      const box = document.createElement("div");
      const title = box.appendChild(document.createElement("strong"));
      title.textContent = p.name;
      for (const line of p.lines) box.appendChild(document.createElement("div")).textContent = line;
      const link = box.appendChild(document.createElement("a"));
      link.href = p.href;
      link.textContent = p.href.startsWith("/hospital/") ? "看醫院頁" : "看科別頁";
      if (share.current) {
        const btn = box.appendChild(document.createElement("button"));
        btn.type = "button";
        btn.className = "pop-share";
        btn.textContent = "分享";
        btn.onclick = () => share.current?.(p.slug);
      }
      const r = 4 + Math.sqrt(p.n) * 1.2, color = p.hollow ? p.color : "#fff";
      const m = L.circleMarker(p.coord, {
        radius: r, color, weight: 2,
        fillColor: p.color, fillOpacity: p.hollow ? 0 : 0.85,
      }).bindPopup(box).addTo(layer.current!);
      if (hover) {
        const tip = document.createElement("div");
        tip.appendChild(document.createElement("strong")).textContent = p.name;
        for (const line of p.lines) tip.appendChild(document.createElement("div")).textContent = line;
        m.bindTooltip(tip, { direction: "top", offset: [0, -r - 4], className: "dot-tip" });
      }
      markers.current.set(p.slug, { m, r, weight: 2, color });
    }
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // 滑過列表的某一列時,地圖上對應的點放大、加黑框並顯示名稱
  useEffect(() => {
    const k = highlight ? markers.current.get(highlight) : undefined;
    if (!k) return;
    k.m.setStyle({ radius: k.r + 4, color: "#0b0b0b", weight: 3 }).bringToFront();
    k.m.openTooltip();
    return () => { k.m.setStyle({ radius: k.r, color: k.color, weight: k.weight }); k.m.closeTooltip(); };
  }, [highlight, sig]);

  // 只在點位集合改變時重新框景,換科別不動視角
  const ids = points.map((p) => p.slug).join();
  useEffect(() => {
    map.current!.invalidateSize(); // 容器尺寸在掛載後才確定,不先更新會框錯範圍
    if (points.length) map.current!.fitBounds(L.latLngBounds(points.map((p) => p.coord)), { padding: [24, 24], maxZoom: 13 });
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="map" />;
}
