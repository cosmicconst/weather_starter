import { useEffect, useState } from 'react';

type Theme = { name: string; createdAt?: string; meta?: Record<string, string> };

const STORAGE_KEY = 'weather:themes';
const ACTIVE_KEY = 'weather:activeTheme';

const BUILT_IN_THEMES: Theme[] = [
  { name: 'apple', createdAt: 'built-in' },
  { name: 'clear-skies', createdAt: 'built-in' },
  { name: 'midnight-forecast', createdAt: 'built-in' },
  { name: 'sunset-glow', createdAt: 'built-in' },
  { name: 'storm-watch', createdAt: 'built-in' },
  { name: 'minimal-mist', createdAt: 'built-in' },
  { name: 'ocean-breeze', createdAt: 'built-in' },
  { name: 'vintage-pilot', createdAt: 'built-in' },
  { name: 'aurora-pulse', createdAt: 'built-in' },
  { name: 'solar-flare', createdAt: 'built-in' },
  { name: 'rainforest-dusk', createdAt: 'built-in' },
  { name: 'tropical-monsoon', createdAt: 'built-in' },
  { name: 'arctic-drift', createdAt: 'built-in' },
];

function loadThemes(): Theme[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Theme[];
  } catch {
    return [];
  }
}

function saveThemes(list: Theme[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function mergeThemeList(existing: Theme[]) {
  return [
    ...BUILT_IN_THEMES,
    ...existing.filter((theme) => !BUILT_IN_THEMES.some((builtin) => builtin.name === theme.name)),
  ];
}

function formatThemeName(name: string) {
  if (name === 'clear-skies') return 'Clear Skies';
  if (name === 'midnight-forecast') return 'Midnight Forecast';
  if (name === 'sunset-glow') return 'Sunset Glow';
  if (name === 'storm-watch') return 'Storm Watch';
  if (name === 'minimal-mist') return 'Minimal Mist';
  if (name === 'ocean-breeze') return 'Ocean Breeze';
  if (name === 'vintage-pilot') return 'Vintage Pilot';
  if (name === 'aurora-pulse') return 'Aurora Pulse';
  if (name === 'solar-flare') return 'Solar Flare';
  if (name === 'rainforest-dusk') return 'Rainforest Dusk';
  if (name === 'tropical-monsoon') return 'Tropical Monsoon';
  if (name === 'arctic-drift') return 'Arctic Drift';
  if (name === 'apple') return 'Apple';
  return name;
}

function applyThemeByName(name: string | null) {
  if (!name) return;
  try {
    localStorage.setItem(ACTIVE_KEY, name);
    document.documentElement.setAttribute('data-theme', name);
  } catch {
    // ignore
  }
}

export function ThemeSelector() {
  const [open, setOpen] = useState(false);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const existing = loadThemes();

    // Save current visual design as "apple" if not present.
    const now = new Date().toISOString();
    const currentDataTheme = document.documentElement.getAttribute('data-theme') ?? 'default';
    const apple: Theme = { name: 'apple', createdAt: now, meta: { dataTheme: currentDataTheme } };

    let savedThemes = existing;
    if (!existing.find((t) => t.name === 'apple')) {
      savedThemes = [apple, ...existing];
      saveThemes(savedThemes);
    }

    setThemes(mergeThemeList(savedThemes));

    const activeName = localStorage.getItem(ACTIVE_KEY) ?? 'apple';
    setActive(activeName);
    applyThemeByName(activeName);
  }, []);

  function saveCurrentAsApple() {
    try {
      const list = loadThemes();
      const now = new Date().toISOString();
      const currentDataTheme = document.documentElement.getAttribute('data-theme') ?? 'default';
      const apple: Theme = { name: 'apple', createdAt: now, meta: { dataTheme: currentDataTheme } };
      const idx = list.findIndex((t) => t.name === 'apple');
      if (idx >= 0) list[idx] = apple;
      else list.unshift(apple);
      saveThemes(list);
      setThemes(mergeThemeList(list));
      applyThemeByName('apple');
      setActive('apple');
    } catch {
      // ignore
    }
  }

  function handleSelect(name: string) {
    applyThemeByName(name);
    setActive(name);
    setOpen(false);
  }

  return (
    <div className="absolute right-4 top-4 z-50 text-sm">
      <div className="relative inline-block text-left">
        <button
          type="button"
          onClick={() => setOpen((s) => !s)}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.12]"
        >
          Theme: {formatThemeName(active ?? '—')}
          <svg
            className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 8l5 5 5-5"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-48 rounded-lg border border-white/10 bg-black/30 p-2 backdrop-blur">
            <div className="flex flex-col gap-1">
              {themes.length === 0 ? (
                <div className="p-2 text-xs text-white/60">No themes</div>
              ) : (
                themes.map((t) => (
                  <button
                    key={t.name}
                    onClick={() => handleSelect(t.name)}
                    className={`w-full rounded-md px-2 py-1 text-left text-xs hover:bg-white/[0.04] ${t.name === active ? 'font-semibold' : 'font-normal'}`}
                  >
                    {formatThemeName(t.name)}
                  </button>
                ))
              )}

              <div className="mt-2 border-t border-white/5 pt-2">
                <button
                  onClick={saveCurrentAsApple}
                  className="w-full rounded-md bg-white/[0.06] px-2 py-1 text-xs font-medium hover:bg-white/[0.1]"
                >
                  Save current as &quot;apple&quot;
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
