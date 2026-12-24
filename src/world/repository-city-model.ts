import type { IslandSize } from "./islands/model";

type CityFile = { path: string; size: number; extension: string };
export const MAX_VISIBLE_BUILDINGS_PER_DISTRICT = 8;

export function districtForPath(path: string) {
  return path.includes("/") ? path.split("/")[0] : "Root";
}

export function filesForDistrict(
  files: CityFile[],
  districtName: string,
  limit = MAX_VISIBLE_BUILDINGS_PER_DISTRICT,
) {
  return files
    .filter((file) => districtForPath(file.path) === districtName)
    .slice(0, limit);
}

export function districtIslandPosition(index: number, total: number): [number, number, number] {
  if (index === 0) return [0, 0, 0];
  const ringCount = Math.max(1, total - 1);
  const angle = ((index - 1) / ringCount) * Math.PI * 2 - Math.PI / 2;
  const radius = total <= 7 ? 20 : total <= 9 ? 24 : 28;
  return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
}

export function districtIslandSize(index: number, visibleFiles: number): IslandSize {
  if (index === 0) return "HQ";
  if (visibleFiles > 5) return "L";
  if (visibleFiles > 2) return "M";
  return "S";
}

export function layoutDistrictFiles<T>(files: T[]) {
  const columns = 3;
  const rows = Math.max(1, Math.ceil(files.length / columns));
  return files.map((file, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return {
      file,
      index,
      x: (column - (Math.min(columns, files.length) - 1) / 2) * 4.8,
      z: (row - (rows - 1) / 2) * 4.2,
    };
  });
}

export function workerHomePosition(index: number, total: number): [number, number, number] {
  const angle = ((index / Math.max(total, 1)) * Math.PI * 2) - Math.PI / 2 + Math.PI / Math.max(total, 3);
  const radius = 17.2;
  return [Math.cos(angle) * radius, 0.38, Math.sin(angle) * radius];
}

export function workerWorkPosition(index: number, total: number): [number, number, number] {
  const angle = ((index / Math.max(total, 1)) * Math.PI * 2) - Math.PI / 2 + Math.PI / Math.max(total, 3);
  const radius = 11.4;
  return [Math.cos(angle) * radius, 0.38, Math.sin(angle) * radius];
}
