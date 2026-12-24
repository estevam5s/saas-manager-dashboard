"use client";

import * as React from "react";

import { geoNaturalEarth1, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// Centroides (lat,lng) dos países mais comuns p/ posicionar os marcadores de visita.
const CENTROIDS: Record<string, [number, number]> = {
  BR: [-51, -10], US: [-98, 39], PT: [-8, 39.5], ES: [-3.7, 40], FR: [2, 46], DE: [10, 51],
  GB: [-1.5, 52.5], IT: [12.5, 42], NL: [5.3, 52], IE: [-8, 53], CA: [-106, 56], MX: [-102, 23],
  AR: [-64, -34], CL: [-71, -30], CO: [-74, 4], PE: [-75, -10], UY: [-56, -33], PY: [-58, -23],
  AO: [17, -12], MZ: [35, -18], JP: [138, 36], CN: [104, 35], IN: [79, 22], AU: [134, -25],
  RU: [90, 61], ZA: [24, -29], NG: [8, 9], EG: [30, 26], AE: [54, 24], SA: [45, 24],
  CH: [8, 47], SE: [15, 62], NO: [8, 61], PL: [19, 52], BE: [4.5, 50.5], AT: [14, 47.5],
  DK: [10, 56], FI: [26, 64], CZ: [15.5, 49.8], GR: [22, 39], TR: [35, 39], IL: [35, 31],
  KR: [128, 36], SG: [104, 1.3], MY: [102, 4], TH: [101, 15], ID: [113, -1], PH: [122, 12],
  NZ: [172, -41], EC: [-78, -1.5], BO: [-65, -17], VE: [-66, 7], CR: [-84, 10], PA: [-80, 9],
};

export function VisitsMap({ data }: { data: { cc: string; count: number }[] }) {
  const ref = React.useRef<SVGSVGElement>(null);
  const [world, setWorld] = React.useState<any>(null);
  const [hover, setHover] = React.useState<{ x: number; y: number; label: string } | null>(null);
  const W = 960, H = 480;

  React.useEffect(() => {
    fetch(WORLD_URL).then((r) => r.json()).then(setWorld).catch(() => {});
  }, []);

  const projection = React.useMemo(() => geoNaturalEarth1().fitSize([W, H], { type: "Sphere" } as any), []);
  const path = React.useMemo(() => geoPath(projection), [projection]);
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  const countries = world ? (feature(world, world.objects.countries) as any).features : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mapa global de visitas</CardTitle>
        <CardDescription>Acessos por país em todos os seus SaaS. O tamanho do círculo reflete o volume.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative w-full overflow-hidden">
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
            <path d={path({ type: "Sphere" } as any) ?? ""} className="fill-muted/30" />
            <path d={path(geoGraticule10() as any) ?? ""} className="fill-none stroke-border" strokeWidth={0.3} />
            {countries.map((c: any, i: number) => (
              <path key={i} d={path(c) ?? ""} className="fill-muted stroke-background hover:fill-muted-foreground/30" strokeWidth={0.4} />
            ))}
            {data.map((d) => {
              const ll = CENTROIDS[d.cc?.toUpperCase()];
              if (!ll) return null;
              const p = projection(ll as any);
              if (!p) return null;
              const r = 4 + (d.count / maxCount) * 22;
              return (
                <circle
                  key={d.cc} cx={p[0]} cy={p[1]} r={r}
                  className="fill-primary/60 stroke-primary cursor-pointer transition-opacity hover:fill-primary"
                  strokeWidth={1}
                  onMouseEnter={() => setHover({ x: p[0], y: p[1], label: `${d.cc}: ${d.count} visita(s)` })}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </svg>
          {hover && (
            <div className="bg-popover text-popover-foreground pointer-events-none absolute rounded-md border px-2 py-1 text-xs shadow-md"
              style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%`, transform: "translate(-50%, -130%)" }}>
              {hover.label}
            </div>
          )}
        </div>
        {data.length === 0 && <p className="text-muted-foreground mt-3 text-center text-sm">Ainda sem visitas registradas. Inclua o pixel de tracking nos sites para popular o mapa.</p>}
      </CardContent>
    </Card>
  );
}
