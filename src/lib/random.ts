/** Криптостойкий генератор случайных чисел (с запасным Math.random) */
export function rand(): number {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 2 ** 32;
  } catch {
    return Math.random();
  }
}

export function randInt(n: number): number {
  return Math.floor(rand() * n);
}

/** Тасование Фишера–Йетса (возвращает новый массив) */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Случайные k элементов без повторов */
export function sample<T>(arr: readonly T[], k: number): T[] {
  return shuffle(arr).slice(0, k);
}

/** Взвешенный случайный выбор */
export function weightedPick<T>(items: readonly T[], weight: (t: T) => number): T | undefined {
  let total = 0;
  const w = items.map((t) => {
    const v = Math.max(0, weight(t));
    total += v;
    return v;
  });
  if (total <= 0) return items[randInt(items.length)];
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= w[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function uid(): string {
  return Date.now().toString(36) + randInt(1e9).toString(36);
}
