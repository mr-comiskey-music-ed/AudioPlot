import React from 'react';
import { AlertTriangle, ChevronRight, Eye, EyeOff, Radio, CheckCircle2, VolumeX, Volume2, Zap } from 'lucide-react';
import { HighlightedSignalPath } from './canvas/signalPath';
import { MixerChannelState, PlacedGear } from '../types';
import { getGearById } from '../data/gearCatalog';

interface SignalPathStripProps {
  path: HighlightedSignalPath | null;
  isHighlightEnabled: boolean;
  onToggleHighlight: () => void;
  onSelectGear: (instanceId: string | null) => void;
  onUpdateChannel?: (channelNumber: number, updates: Partial<MixerChannelState>) => void;
  mixerChannels: MixerChannelState[];
  placedGear: PlacedGear[];
}

const HEALTH_STYLE: Record<string, string> = {
  healthy: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
  warning: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
  muted: 'bg-rose-500/20 border-rose-500/40 text-rose-300',
  unpatched: 'bg-white/10 border-white/20 text-stone-400',
};

// Shortest wording for the cells (the full names stay in each cell's tooltip), so a long chain fits.
const shortLabel = (label: string): string =>
  label
    .replace(/^Snake IN #(\d+)$/, 'Snake $1')
    .replace(/^Mixer CH (\d+)$/, 'CH $1')
    .replace('Main PA Speakers', 'Main PA')
    .replace('Stage Monitors & IEMs', 'Monitors')
    .replace('Snake XLR Outs', 'Snake out')
    .replace('Control Room Monitors', 'Control room');

/**
 * The signal path for the selected gear as one horizontal line of cells, sized to sit in the middle of
 * the console toolbar (the empty space between "Console / Mixer" and the buttons). It adds no height to
 * the layout, so the plot keeps its room. The diagnosis is the health pill's tooltip.
 */
export const SignalPathStrip: React.FC<SignalPathStripProps> = ({
  path,
  isHighlightEnabled,
  onToggleHighlight,
  onSelectGear,
  onUpdateChannel,
  mixerChannels,
  placedGear,
}) => {
  // The toolbar toggles the mixer on click; nothing in here should.
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  if (!path) return <div className="flex-1" />;

  const targetGear = placedGear.find((g) => g.instanceId === path.selectedGearId);
  const targetName = (targetGear && getGearById(targetGear.gearId)?.name) || 'Selected gear';
  const primaryChannelNum = Array.from(path.mixerChannelNumbers)[0];
  const primaryChannel = primaryChannelNum ? mixerChannels.find((c) => c.channelNumber === primaryChannelNum) : null;

  return (
    <div
      id="signal-path-strip"
      onClick={stop}
      onMouseDown={stop}
      className="flex-1 min-w-0 mx-3 flex items-center gap-1.5 cursor-default"
      aria-label={`Signal path for ${targetName}`}
    >
      <div className="flex items-center gap-1 overflow-x-auto min-w-0 py-0.5">
        {path.nodes.map((node, idx) => {
          const isSelected = node.id === path.selectedGearId;
          const canSelect = !node.id.startsWith('dest_') && !node.id.startsWith('snake_in_') && !node.id.startsWith('mixer_ch_');
          return (
            <React.Fragment key={node.id}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-cyan-400/70 shrink-0" aria-hidden />}
              <button
                onClick={() => canSelect && onSelectGear(node.id)}
                title={[node.label, node.subLabel, node.statusText].filter(Boolean).join(' · ')}
                className={`px-1.5 py-0.5 rounded-md border flex items-center gap-1 shrink-0 text-[11px] font-bold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                    : canSelect
                    ? 'bg-white/5 hover:bg-white/15 border-white/10 hover:border-cyan-400/50 text-stone-200 cursor-pointer'
                    : 'bg-white/5 border-white/10 text-stone-300 cursor-default'
                }`}
              >
                <span className="max-w-[90px] truncate">{shortLabel(node.label)}</span>
                {node.status === 'warning' && <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />}
                {node.status === 'muted' && <VolumeX className="w-3 h-3 text-rose-400 shrink-0" />}
              </button>
            </React.Fragment>
          );
        })}
      </div>

      <div
        title={path.healthMessage}
        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 shrink-0 ${HEALTH_STYLE[path.health] ?? HEALTH_STYLE.unpatched}`}
      >
        {path.health === 'healthy' && <CheckCircle2 className="w-3 h-3" />}
        {path.health === 'warning' && <AlertTriangle className="w-3 h-3" />}
        {path.health === 'muted' && <VolumeX className="w-3 h-3" />}
        {path.health === 'unpatched' && <Radio className="w-3 h-3" />}
        <span className="capitalize">{path.health}</span>
      </div>

      {path.health === 'warning' && primaryChannel && onUpdateChannel && (
        <button
          onClick={() => onUpdateChannel(primaryChannel.channelNumber, { phantomPower: true })}
          className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Zap className="w-3 h-3 fill-current" />
          <span>+48V</span>
        </button>
      )}
      {path.health === 'muted' && primaryChannel && onUpdateChannel && (
        <button
          onClick={() => onUpdateChannel(primaryChannel.channelNumber, { muted: false })}
          className="px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Volume2 className="w-3 h-3" />
          <span>Unmute</span>
        </button>
      )}

      <button
        id="btn-toggle-signal-highlight"
        onClick={onToggleHighlight}
        aria-pressed={isHighlightEnabled}
        title={isHighlightEnabled ? 'Path is glowing on the plot. Click to turn off.' : 'Click to glow this path on the plot'}
        className={`p-1 rounded-md border shrink-0 cursor-pointer transition-colors ${
          isHighlightEnabled
            ? 'bg-cyan-500 border-cyan-400 text-stone-950'
            : 'bg-white/5 hover:bg-white/15 border-white/10 text-stone-400 hover:text-stone-200'
        }`}
      >
        {isHighlightEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
