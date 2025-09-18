// src/components/AIMealPlanner.jsx
import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useData } from '../context/DataContext';

const API_BASE = import.meta.env.VITE_API_BASE || ''; // same-origin by default

export default function AIMealPlanner() {
  const { inventory = [], plans = [], handleAddPlan } = useData();

  // settings (persist lightly in localStorage)
  const [days, setDays] = useState(() => Number(localStorage.getItem('ai_days') || 3));
  const [perMealCubes, setPerMealCubes] = useState(() => Number(localStorage.getItem('ai_perMeal') || 2));
  const [maxIngredients, setMaxIngredients] = useState(() => Number(localStorage.getItem('ai_maxIng') || 3));
  const [onlyInventory, setOnlyInventory] = useState(() => localStorage.getItem('ai_onlyInv') !== 'false');
  const [preferences, setPreferences] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ai_prefs') || '{}');
    } catch {
      return {};
    }
  });

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]); // normalized results

  const usableInventory = useMemo(
    () =>
      inventory
        .filter(i => (i.cubesLeft ?? 0) > 0 && !i.hidden)
        .map(i => ({ id: i.id, name: i.name, cubesLeft: Number(i.cubesLeft || 0) })),
    [inventory]
  );

  function persist() {
    localStorage.setItem('ai_days', String(days));
    localStorage.setItem('ai_perMeal', String(perMealCubes));
    localStorage.setItem('ai_maxIng', String(maxIngredients));
    localStorage.setItem('ai_onlyInv', String(onlyInventory));
    localStorage.setItem('ai_prefs', JSON.stringify(preferences));
  }

  const handlePrefChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      const current = preferences[name] || [];
      const newTextures = checked ? [...current, value] : current.filter(t => t !== value);
      setPreferences(p => ({ ...p, [name]: newTextures }));
    } else {
      setPreferences(p => ({ ...p, [name]: value }));
    }
  };

  async function handleGenerate() {
    persist();
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch(`${API_BASE}/api/ai/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          days,
          perMealCubes,
          maxIngredients,
          onlyInventory,
          inventory: usableInventory,
          preferences: {
            ...preferences,
            allergies: (preferences.allergies || '').split(',').map(s => s.trim()).filter(Boolean),
          },
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      const data = await res.json();

      // Normalize a few possible response shapes:
      // Expecting: { days: [ { date, meals: [ { mealType, items, spices, texture, notes } ] } ] }
      const normalized = (data?.days || data?.plan || data || []).map((d, di) => {
        const date = d?.date || new Date(Date.now() + di * 86400000).toISOString().slice(0, 10);
        const meals = (d?.meals || []).map(m => ({
          mealType: (m?.mealType || 'Lunch').toLowerCase(),
          items: (m?.items || []).map(it => ({
            name: it?.name || 'Unknown',
            cubes: Number(it?.cubes || 1),
          })),
          spices: m?.spices || [],
          texture: m?.texture || '',
          notes: m?.notes || '',
        }));
        return { date, meals };
      });

      setResults(normalized);
      toast.success('AI suggestions ready');
    } catch (err) {
      console.error('[AI plan] error:', err);
      toast.error('AI plan failed. Check console for details.');
    } finally {
      setLoading(false);
    }
  }

  async function addOne(meal, dateYMD) {
    // add as separate plan entries (one per item or as a single recipe-like entry)
    const mealType = (meal.mealType || 'lunch').toLowerCase();

    // If AI grouped items, add them one-by-one as ingredient plans
    for (const it of meal.items || []) {
      const invMatch = inventory.find(x => x.name.toLowerCase() === it.name.toLowerCase());
      if (!invMatch) continue;
      await handleAddPlan?.({
        date: new Date(`${dateYMD}T00:00:00`),
        mealType,
        itemId: invMatch.id,
        isRecipe: false,
        amount: Number(it.cubes || 1),
      });
    }
    toast.success(`Added ${mealType} to planner`);
  }

  return (
    <section className="card space-y-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-xl font-bold">AI Meal Suggestions</h3>
            <p className="text-muted text-sm">
              Generates meal ideas. Edit quantities in Planner after adding.
            </p>
          </div>
          <button
            type="button"
            className="btn-primary ml-2"
            onClick={handleGenerate}
            disabled={loading}
            aria-busy={loading ? 'true' : 'false'}
          >
            {loading ? 'Generating…' : 'Generate'}
          </button>
        </div>

        {/* Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Column 1: Core settings */}
          <div className="space-y-3">
            <h4 className="font-semibold">Options</h4>
            <div>
              <label className="block text-xs text-muted">Days</label>
              <input
                className="input w-full"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                max="14"
                value={days}
                onChange={(e) => setDays(Number(e.target.value || 1))}
              />
            </div>
            <div>
              <label className="block text-xs text-muted">Cubes/meal</label>
              <input
                className="input w-full"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                max="6"
                value={perMealCubes}
                onChange={(e) => setPerMealCubes(Number(e.target.value || 1))}
              />
            </div>
            <div>
              <label className="block text-xs text-muted">Max ingredients</label>
              <input
                className="input w-full"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                max="5"
                value={maxIngredients}
                onChange={(e) => setMaxIngredients(Number(e.target.value || 1))}
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyInventory}
                onChange={(e) => setOnlyInventory(e.target.checked)}
                className="h-4 w-4"
              />
              <span className="text-sm">Use inventory only</span>
            </label>
          </div>

          {/* Column 2: Preferences */}
          <div className="space-y-3">
            <h4 className="font-semibold">Preferences</h4>
            <div>
              <label className="block text-xs text-muted">Allergies (comma-separated)</label>
              <input
                name="allergies"
                className="input w-full"
                type="text"
                value={preferences.allergies || ''}
                onChange={handlePrefChange}
                placeholder="e.g. peanuts, dairy"
              />
            </div>
            <div>
              <label className="block text-xs text-muted">Textures</label>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                {['pureed', 'mashed', 'soft solids'].map(tex => (
                  <label key={tex} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="textures"
                      value={tex}
                      checked={(preferences.textures || []).includes(tex)}
                      onChange={handlePrefChange}
                      className="h-4 w-4"
                    />
                    <span className="text-sm capitalize">{tex}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted">Other notes or preferences</label>
              <textarea
                name="notes"
                className="input w-full"
                rows="3"
                value={preferences.notes || ''}
                onChange={handlePrefChange}
                placeholder="e.g. Loves sweet potato, introduce more variety"
              />
            </div>
          </div>
        </div>
      </div>

      {!!results.length && (
        <div className="space-y-4">
          {results.map((day, dIdx) => (
            <div key={dIdx} className="rounded-xl border border-[var(--border-light)] dark:border-[var(--border-dark)] p-3">
              <div className="text-sm font-semibold mb-2">
                {day.date}
              </div>
              <div className="space-y-2">
                {(day.meals || []).map((meal, mIdx) => (
                  <div key={mIdx} className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-xs uppercase font-bold mb-1">{meal.mealType}</div>
                        <div className="text-sm">
                          {(meal.items || []).map((it, iIdx) => (
                            <span key={iIdx} className="inline-block mr-2 mb-1 badge">
                              {it.name} ({it.cubes})
                            </span>
                          ))}
                          {meal.spices?.length ? (
                            <span className="inline-block ml-1 text-xs text-muted">
                              • spice: {meal.spices.join(', ')}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="pill"
                        onClick={() => addOne(meal, day.date)}
                      >
                        Add to Planner
                      </button>
                    </div>
                    {meal.texture && (
                      <div className="mt-1 text-xs text-muted">
                        Texture: <span className="font-semibold">{meal.texture}</span>
                      </div>
                    )}
                    {meal.notes && (
                      <div className="mt-1 text-xs text-muted italic">
                        &quot;{meal.notes}&quot;
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!results.length && !loading && (
        <div className="text-sm text-muted">No suggestions yet. Set your options and tap Generate.</div>
      )}
    </section>
  );
}
