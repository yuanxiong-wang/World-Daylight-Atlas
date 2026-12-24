import { isCompactViewport } from '../utils/platform';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Layers, MapPin, Menu, Pause, Play } from 'lucide-react';
import type { CityData, GlobeLayerSettings, ViewMode } from '../types';
import { getSolarPosition, getSolarTimes, getSolarMilestones } from '../utils/solarCalculator';
import { getLunarPhase } from '../utils/lunarCalculator';
import { formatDaylight } from '../utils/daylightCalendar';
import { stepUtcDays } from '../utils/globeInteraction';
import { MoonDiskSVG } from './MoonPhaseBadge';
import { CitySearch } from './CitySearch';
import { PhotographyLight } from './PhotographyLight';
import { LocalClock } from './LocalClock';
import { Dialog } from './Dialog';

export type MobileTool = 'tour' | 'share' | 'calendar' | 'compare' | 'sky' | 'analytics' | 'inspector';
type Sheet = 'cities' | 'city' | 'time' | 'layers' | 'tools' | 'moon';

const LAYER_OPTIONS = [
  ['showSunTrajectory', "Today's solar path"], ['showSeasonalPaths', 'Seasonal solar paths'],
  ['showCities', 'City markers'], ['showAtmosphere', 'Atmosphere'], ['showClouds', 'Clouds'],
  ['showNightLights', 'Night lights'], ['showTerminator', 'Daylight boundary'],
  ['showTwilightBands', 'Twilight boundaries'], ['showSubsolarPoint', 'Subsolar point'],
  ['showSunRays', 'Sun rays'], ['showGraticule', 'Latitude / longitude grid'], ['autoRotate', 'Auto-rotate globe'],
] as const;

export function MobileControls({ cityLocked, onToggleCityLock, reducedMotion, currentDate, cities, selectedCity, layers, viewMode, isPlaying,
  playbackSpeed, onSelectCity, onUpdateDate, onUpdateLayers, onChangeViewMode, onTogglePlay,
  onChangeSpeed, onResetToNow, onCameraPreset, onOpenTool }: {
  cityLocked: boolean; onToggleCityLock: () => void; reducedMotion: boolean; currentDate: Date; cities: CityData[]; selectedCity: CityData | null;
  layers: GlobeLayerSettings; viewMode: ViewMode; isPlaying: boolean; playbackSpeed: number;
  onSelectCity: (city: CityData | null) => void; onUpdateDate: (date: Date) => void;
  onUpdateLayers: (layers: Partial<GlobeLayerSettings>) => void;
  onChangeViewMode: (mode: ViewMode) => void; onTogglePlay: () => void;
  onChangeSpeed: (speed: number) => void; onResetToNow: () => void;
  onCameraPreset: (preset: string) => void; onOpenTool: (tool: MobileTool) => void;
}) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const toolsRef = useRef<HTMLButtonElement>(null);
  const solar = selectedCity ? getSolarPosition(selectedCity.lat, selectedCity.lng, currentDate) : null;
  const times = useMemo(() => selectedCity ? getSolarTimes(selectedCity.lat, selectedCity.lng, currentDate) : null,
    [selectedCity, currentDate]);
  const lunar = useMemo(() => getLunarPhase(currentDate), [currentDate]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (!isCompactViewport()) setSheet(null); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);
  const openTool = (tool: MobileTool) => {
    // Restore focus to a persistent control after the next dialog closes.
    toolsRef.current?.focus();
    setSheet(null);
    onOpenTool(tool);
  };
  const focus = (preset: string) => {
    onChangeViewMode('3d-globe');
    onCameraPreset(preset);
    setSheet(null);
  };
  const button = 'press min-h-11 rounded-2xl bg-white/8 px-3 py-2 text-sm text-left hover:bg-white/12 disabled:opacity-40 cursor-pointer';
  const titles: Record<Sheet, string> = {
    cities: 'Choose a city', city: selectedCity?.name ?? 'Location details', time: 'Time & playback',
    layers: 'Globe layers', tools: 'Atlas tools', moon: 'Moon phases',
  };
  const clock = (date: Date | null) => date && selectedCity ? date.toLocaleTimeString('en-US', {
    timeZone: selectedCity.timezone, hour: '2-digit', minute: '2-digit',
  }) : '—';
  return (
    <div className="native-mobile-controls lg:hidden">
      <header data-testid="mobile-header" className="fixed top-0 inset-x-0 z-20 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="glass flex items-center justify-between gap-2 rounded-[22px] px-3 py-1.5">
          <div className="min-w-0">
            <h1 className="text-[13px] font-semibold tracking-tight text-white truncate">World Daylight Atlas</h1>
            <p data-testid="utc-clock" className="text-[10px] tabular-nums text-slate-400">{currentDate.toISOString().slice(0, 10)} · {currentDate.toISOString().slice(11, 16)} UTC</p>
            <LocalClock date={currentDate} className="text-[10px] tabular-nums text-slate-400" />
          </div>
          <button onClick={() => { onChangeViewMode(viewMode === '3d-globe' ? '2d-map' : '3d-globe'); setSheet(null); }}
            aria-label={viewMode === '3d-globe' ? 'Switch to 2D map' : 'Switch to 3D globe'}
            className="press shrink-0 min-h-11 min-w-11 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer">
            {viewMode === '3d-globe' ? '2D' : '3D'}
          </button>
        </div>
      </header>

      <nav data-testid="mobile-navigation" aria-label="Mobile atlas controls"
        className="fixed bottom-0 inset-x-0 z-30 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="glass overflow-hidden rounded-[24px]">
        {selectedCity && solar && <button onClick={() => setSheet('city')}
          aria-label={`City details for ${selectedCity.name}`} aria-expanded={sheet === 'city'}
          className="w-full min-h-11 px-4 flex items-center justify-between gap-3 text-xs cursor-pointer">
          <span className="truncate font-semibold text-white">{selectedCity.name}</span>
          <span className="shrink-0 text-slate-400">{cityLocked ? 'Locked · ' : ''}{solar.elevation.toFixed(1)}° · Details</span>
        </button>}
        <div className="grid grid-cols-5 gap-1 px-1 pb-1">
          {[
            { id: 'cities', label: 'Cities', icon: MapPin }, { id: 'time', label: 'Time', icon: Clock },
          ].map(item => <button key={item.id} onClick={() => setSheet(item.id as Sheet)} aria-expanded={sheet === item.id}
            className={`press min-h-14 flex flex-col items-center justify-center gap-1 rounded-2xl text-[10px] cursor-pointer ${sheet === item.id ? 'bg-white/12 text-white' : 'text-slate-300'}`}>
            <item.icon size={18} /><span>{item.label}</span>
          </button>)}
          <button onClick={onTogglePlay} aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            className="press min-h-14 flex flex-col items-center justify-center gap-1 rounded-2xl text-[10px] text-amber-200 cursor-pointer">
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}<span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button onClick={() => setSheet('layers')} aria-expanded={sheet === 'layers'}
            className={`press min-h-14 flex flex-col items-center justify-center gap-1 rounded-2xl text-[10px] cursor-pointer ${sheet === 'layers' ? 'bg-white/12 text-white' : 'text-slate-300'}`}>
            <Layers size={18} /><span>Layers</span>
          </button>
          <button ref={toolsRef} onClick={() => setSheet('tools')} aria-expanded={sheet === 'tools'}
            className={`press min-h-14 flex flex-col items-center justify-center gap-1 rounded-2xl text-[10px] cursor-pointer ${sheet === 'tools' ? 'bg-white/12 text-white' : 'text-slate-300'}`}>
            <Menu size={18} /><span>Tools</span>
          </button>
        </div>
        </div>
      </nav>

      {sheet && <Dialog title={titles[sheet]} placement="bottom" onClose={() => setSheet(null)}>
        {sheet === 'cities' && <CitySearch cities={cities} selectedId={selectedCity?.id} onSelect={city => {
          onSelectCity(city); onChangeViewMode('3d-globe'); setSheet(null);
        }} />}

        {sheet === 'city' && selectedCity && solar && times && <div className="space-y-4">
          <p className="text-sm text-slate-400">{selectedCity.country} · {Math.abs(selectedCity.lat).toFixed(1)}°{selectedCity.lat >= 0 ? 'N' : 'S'}, {Math.abs(selectedCity.lng).toFixed(1)}°{selectedCity.lng >= 0 ? 'E' : 'W'}</p>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-slate-400">Sun altitude</dt><dd className="text-amber-300">{solar.elevation.toFixed(1)}° · {solar.phaseLabel}</dd></div>
            <div><dt className="text-slate-400">Daylight</dt><dd>{formatDaylight(times.dayLengthMinutes)}</dd></div>
            <div><dt className="text-slate-400">Sunrise</dt><dd>{clock(times.sunrise)}</dd></div>
            <div><dt className="text-slate-400">Sunset</dt><dd>{clock(times.sunset)}</dd></div>
          </dl>
          <button onClick={onToggleCityLock} aria-pressed={cityLocked} className={button}>{cityLocked ? 'Unlock city' : 'Lock city'}</button>
          <PhotographyLight city={selectedCity} currentDate={currentDate} />
          <div className="grid grid-cols-2 gap-2">
            <button className={button} onClick={() => focus('focus-trajectory')}>3D Sky Dome</button>
            <button className={button} onClick={() => openTool('inspector')}>Trajectory chart</button>
            <button className={button} onClick={() => openTool('calendar')}>Annual daylight</button>
            <button className={button} onClick={() => openTool('sky')}>Ground-level sky</button>
          </div>
          <button onClick={() => { onSelectCity(null); setSheet(null); }} className="min-h-11 text-xs text-slate-400 underline cursor-pointer">Clear selected location</button>
        </div>}

        {sheet === 'time' && <div className="space-y-5">
          {reducedMotion && <p className="text-xs text-slate-400">Reduced motion: playback steps once per second; automatic rotation is off.</p>}
          <label className="block text-sm">Simulation time (UTC)
            <input type="datetime-local" value={currentDate.toISOString().slice(0, 16)} min="1900-01-01T00:00" max="2100-12-31T23:59"
              onChange={event => { const date = new Date(`${event.target.value}Z`); if (Number.isFinite(date.getTime())) onUpdateDate(date); }}
              className="atlas-field mt-2 text-base" />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button className={button} onClick={() => onUpdateDate(stepUtcDays(currentDate, -1))}>−1 day</button>
            <button className={button} onClick={() => { onResetToNow(); setSheet(null); }}>Now</button>
            <button className={button} onClick={() => onUpdateDate(stepUtcDays(currentDate, 1))}>+1 day</button>
          </div>
          <fieldset><legend className="text-sm mb-2">Playback speed</legend>
            <div className="grid grid-cols-3 gap-2">{[[1, '1×'], [60, '1 min/s'], [300, '5 min/s'], [1800, '30 min/s'], [3600, '1 hour/s']].map(([value, label]) => (
              <button key={value} aria-pressed={playbackSpeed === value} className={`${button} ${playbackSpeed === value ? 'border-sky-400 text-sky-300' : ''}`}
                onClick={() => onChangeSpeed(Number(value))}>{label}</button>
            ))}</div>
          </fieldset>
          <div className="grid grid-cols-2 gap-2">{getSolarMilestones(currentDate.getUTCFullYear()).map(milestone => <button key={milestone.id} className={button}
            style={{ color: milestone.color }} onClick={() => {
              onUpdateDate(new Date(milestone.date)); setSheet(null);
            }}>{milestone.name}</button>)}</div>
        </div>}

        {sheet === 'layers' && <div className="space-y-1">
          {LAYER_OPTIONS.map(([key, label]) => <label key={key} className="min-h-12 flex items-center justify-between gap-3 border-b border-white/8 py-2 text-sm cursor-pointer">
            {label}<input type="checkbox" disabled={key === 'autoRotate' && reducedMotion} checked={key === 'autoRotate' && reducedMotion ? false : layers[key]} onChange={event => onUpdateLayers({ [key]: event.target.checked })} className="atlas-switch" />
          </label>)}
          <label className="block pt-4 text-sm">Cloud opacity
            <input type="range" min="0" max="1" step="0.1" value={layers.cloudOpacity} onChange={event => onUpdateLayers({ cloudOpacity: Number(event.target.value) })} className="mt-3 w-full accent-amber-200" />
          </label>
        </div>}

        {sheet === 'tools' && <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2">{([
            ['tour', 'Helix globe tour'], ['share', 'Share view'], ['calendar', 'Annual daylight'], ['compare', 'Compare cities'],
            ['sky', 'Ground-level sky'], ['analytics', 'Solar analytics'], ['inspector', 'Trajectory chart'],
          ] as const).map(([tool, label]) => <button key={tool} className={button}
            disabled={!selectedCity && ['calendar', 'sky', 'inspector'].includes(tool)} onClick={() => openTool(tool)}>{label}</button>)}
            <button className={button} onClick={() => setSheet('moon')}>Moon phases</button>
          </div>
          <fieldset><legend className="mb-2 text-xs text-slate-400 uppercase tracking-wide">Camera views</legend>
            <div className="grid grid-cols-2 gap-2">{[
              ['focus-city', 'Selected city'], ['focus-trajectory', '3D Sky Dome'], ['solar-view', 'Sun-facing Earth'],
              ['north-pole', 'North Pole'], ['south-pole', 'South Pole'], ['equator-view', 'Equator'],
            ].map(([preset, label]) => <button key={preset} className={button}
              disabled={!selectedCity && preset.startsWith('focus-')} onClick={() => focus(preset)}>{label}</button>)}</div>
          </fieldset>
        </div>}

        {sheet === 'moon' && <div className="space-y-4">
          <div className="flex items-center gap-4"><MoonDiskSVG illumination={lunar.illumination} elongationDeg={lunar.elongationDeg} size={64} />
            <div><p className="text-lg text-amber-300">{lunar.phaseName}</p><p className="text-sm text-slate-400">{lunar.illumination.toFixed(1)}% illuminated · age {lunar.ageDays.toFixed(1)} days</p></div>
          </div>
          <button className={`${button} w-full`} onClick={() => { onUpdateDate(lunar.nextFullMoonDate); setSheet(null); }}>Next full moon · {lunar.nextFullMoonDate.toLocaleDateString('en-US', { timeZone: 'UTC' })}</button>
          <button className={`${button} w-full`} onClick={() => { onUpdateDate(lunar.nextNewMoonDate); setSheet(null); }}>Next new moon · {lunar.nextNewMoonDate.toLocaleDateString('en-US', { timeZone: 'UTC' })}</button>
        </div>}
      </Dialog>}
    </div>
  );
}
