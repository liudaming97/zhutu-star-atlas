/* 《铸途星图》TypeScript 确定性地理聚类 + 2-Opt TSP 排程引擎（0 Token · <2ms · 离线可用） */

export interface GeoPlaceInput {
  name: string;
  lat?: number | null;
  lng?: number | null;
  cat?: string;
  stamina?: number;
  isRemote?: boolean;
  [k: string]: unknown;
}

export interface ClusterScheduleResult<T extends GeoPlaceInput> {
  days: T[][];
  elapsedMs: number;
}

function dist2(a: [number, number], b: [number, number]): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

export function clusterAndOrderPlaces<T extends GeoPlaceInput>(
  places: T[],
  dayCount: number,
  fallbackCenter: [number, number],
  resolveCoord?: (p: T) => [number, number] | null
): ClusterScheduleResult<T> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const valid = places.filter(p => p && p.name);
  const K = Math.max(1, Math.min(Math.max(1, dayCount), valid.length));
  if (!valid.length) return { days: [], elapsedMs: 0 };

  const nodes = valid.map(p => {
    const c = resolveCoord ? resolveCoord(p) : null;
    const pt: [number, number] = c
      ? c
      : (Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
          ? [Number(p.lat), Number(p.lng)]
          : fallbackCenter);
    return { p, pt };
  });

  // 1. 确定性 K-Means++ 地理聚类（最远点初始化，结果 100% 可复现）
  const centroids: [number, number][] = [[nodes[0].pt[0], nodes[0].pt[1]]];
  while (centroids.length < K) {
    let farIdx = 0;
    let farD = -1;
    for (let i = 0; i < nodes.length; i++) {
      let md = Infinity;
      for (const c of centroids) {
        const d = dist2(nodes[i].pt, c);
        if (d < md) md = d;
      }
      if (md > farD) {
        farD = md;
        farIdx = i;
      }
    }
    centroids.push([nodes[farIdx].pt[0], nodes[farIdx].pt[1]]);
  }

  const maxPerDay = Math.max(2, Math.ceil(nodes.length / K) + 1);
  let clusters: typeof nodes[] = Array.from({ length: K }, () => []);
  for (let iter = 0; iter < 12; iter++) {
    clusters = Array.from({ length: K }, () => []);
    for (const nd of nodes) {
      const ranked = centroids
        .map((c, ci) => ({ ci, d: dist2(nd.pt, c) }))
        .sort((a, b) => a.d - b.d);
      const pick = ranked.find(r => clusters[r.ci].length < maxPerDay) || ranked[0];
      clusters[pick.ci].push(nd);
    }
    for (let ci = 0; ci < K; ci++) {
      const cl = clusters[ci];
      if (!cl.length) continue;
      let sLat = 0;
      let sLng = 0;
      for (const x of cl) {
        sLat += x.pt[0];
        sLng += x.pt[1];
      }
      centroids[ci] = [sLat / cl.length, sLng / cl.length];
    }
  }

  // 2. 跨天贪心最近邻 + 3. 单日 2-Opt TSP 路径优化
  const nonEmpty = clusters
    .map((cl, i) => ({ cl, c: centroids[i] }))
    .filter(x => x.cl.length > 0)
    .sort((a, b) => a.c[1] - b.c[1]);

  const orderedDays: T[][] = [];
  const used = new Set<number>();
  let cur = 0;

  while (orderedDays.length < nonEmpty.length) {
    used.add(cur);
    const arr = nonEmpty[cur].cl.slice();
    if (arr.length >= 3) {
      for (let pass = 0; pass < 5; pass++) {
        let improved = false;
        for (let i = 0; i < arr.length - 2; i++) {
          for (let j = i + 2; j < arr.length; j++) {
            const before = dist2(arr[i].pt, arr[i + 1].pt) + (j + 1 < arr.length ? dist2(arr[j].pt, arr[j + 1].pt) : 0);
            const after = dist2(arr[i].pt, arr[j].pt) + (j + 1 < arr.length ? dist2(arr[i + 1].pt, arr[j + 1].pt) : 0);
            if (after + 1e-9 < before) {
              const rev = arr.slice(i + 1, j + 1).reverse();
              arr.splice(i + 1, rev.length, ...rev);
              improved = true;
            }
          }
        }
        if (!improved) break;
      }
    }
    orderedDays.push(arr.map(x => x.p));
    let nextIdx = -1;
    let bestD = Infinity;
    for (let idx = 0; idx < nonEmpty.length; idx++) {
      if (used.has(idx)) continue;
      const d = dist2(nonEmpty[cur].c, nonEmpty[idx].c);
      if (d < bestD) {
        bestD = d;
        nextIdx = idx;
      }
    }
    if (nextIdx < 0) break;
    cur = nextIdx;
  }

  const elapsedMs = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
  return { days: orderedDays, elapsedMs };
}
