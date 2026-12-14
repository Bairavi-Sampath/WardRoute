import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HOSPITAL_FLOOR_PLANS } from './hospitalFloorPlans';
import type { FloorNumber, GraphEdge, GraphNode } from '@/types/graph';

interface InteractiveFloorMapProps {
  floor: FloorNumber;
  nodes: GraphNode[];
  edges: GraphEdge[];
  highlightedNodeIds?: string[];
  highlightedEdgeIds?: string[];
  selectedNodeId?: string | null;
  fromNodeId?: string;
  toNodeId?: string;
  onSelectNode?: (node: GraphNode) => void;
}

const floorTitles: Record<FloorNumber, string> = {
  1: 'Ground Floor — Entrance, Emergency & Outpatient',
  2: 'First Floor — Diagnostics, ICU step-down & Consulting',
  3: 'Second Floor — ICU, Wards & Staff Facilities',
};

const mapColor = (token: string) => `rgb(var(--${token}))`;

const roomFill: Record<string, string> = {
  clinical: mapColor('map-room-clinical'),
  service: mapColor('map-room-service'),
  circulation: mapColor('map-room-circulation'),
  core: mapColor('map-room-core'),
  entrance: mapColor('map-room-entrance'),
};

const roomStroke: Record<string, string> = {
  clinical: mapColor('map-outline'),
  service: mapColor('map-outline'),
  circulation: mapColor('map-outline'),
  core: mapColor('primary'),
  entrance: mapColor('route-line'),
};

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="h-2.5 w-2.5 rounded-full ring-2 ring-white"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

function shortLabel(value: string, max = 20) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function InteractiveFloorMap({
  floor,
  nodes,
  edges,
  highlightedNodeIds = [],
  highlightedEdgeIds = [],
  selectedNodeId,
  fromNodeId,
  toNodeId,
  onSelectNode,
}: InteractiveFloorMapProps) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const highlightedEdgeSet = new Set(highlightedEdgeIds);
  const highlightedNodeSet = new Set(highlightedNodeIds);
  const plan = HOSPITAL_FLOOR_PLANS[floor];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-surface-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-surface-muted/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-pine">
            {floorTitles[floor]}
          </span>
          <span className="rounded-full border border-status-warning/40 bg-status-warning-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-status-warning">
            Demo hospital
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
          <LegendDot color={mapColor('map-start')} label="Starting point" />
          <LegendDot color={mapColor('destination-pin')} label="Destination" />
          <LegendDot color={mapColor('route-line')} label="Route" />
          <LegendDot color={mapColor('status-danger')} label="Closed" />
          <LegendDot color={mapColor('primary')} label="Elevator / stairs" />
        </div>
      </div>

      <TransformWrapper initialScale={1} minScale={0.65} maxScale={3}>
        {({ zoomIn, zoomOut, resetTransform }) => (
          <div className="relative bg-surface-muted/40">
            <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 rounded-xl border border-slate-200 bg-surface-card/95 p-1 shadow-soft backdrop-blur">
              <button
                type="button"
                onClick={() => zoomIn()}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-brand-teal-light hover:text-brand-pine"
                aria-label="Zoom in map"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => zoomOut()}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-brand-teal-light hover:text-brand-pine"
                aria-label="Zoom out map"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => resetTransform()}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-brand-teal-light hover:text-brand-pine"
                aria-label="Reset map zoom"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>

            <TransformComponent
              wrapperClass="w-full"
              wrapperStyle={{ width: '100%', height: '440px' }}
              contentStyle={{ width: '100%', height: '440px' }}
            >
              <svg
                viewBox="0 0 1000 560"
                width="1000"
                height="560"
                className="h-[440px] w-full select-none"
                role="img"
                aria-label={`Interactive demo hospital floor plan for Floor ${floor}. This is a sample hospital, not a real facility.`}
              >
                <defs>
                  <pattern
                    id={`grid-f${floor}`}
                    width="20"
                    height="20"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 20 0 L 0 0 0 20"
                      fill="none"
                      stroke={mapColor('map-grid')}
                      strokeWidth="1"
                    />
                  </pattern>
                  <pattern
                    id={`ward-hatch-f${floor}`}
                    width="12"
                    height="12"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="12"
                      stroke={mapColor('map-grid')}
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                {/* Building slab and demo watermark */}
                <rect x="20" y="20" width="960" height="520" rx="20" fill={mapColor('map-floor')} stroke={mapColor('map-outline')} strokeWidth="2" />
                <rect x="20" y="20" width="960" height="520" rx="20" fill={`url(#grid-f${floor})`} />
                <text
                  x="38"
                  y="48"
                  fontSize="13"
                  fontWeight="800"
                  letterSpacing="1.8"
                  fill={mapColor('text-primary')}
                  opacity="0.72"
                >
                  WARDROUTE DEMO HOSPITAL
                </text>
                <text
                  x="38"
                  y="64"
                  fontSize="9"
                  fontWeight="600"
                  letterSpacing="1.1"
                  fill={mapColor('map-muted')}
                >
                  SAMPLE LAYOUT — NOT A REAL FACILITY
                </text>
                <text
                  x="962"
                  y="48"
                  textAnchor="end"
                  fontSize="12"
                  fontWeight="800"
                  fill={mapColor('primary')}
                >
                  {plan.title.toUpperCase()}
                </text>
                <text
                  x="962"
                  y="64"
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="600"
                  fill={mapColor('map-muted')}
                >
                  {plan.subtitle}
                </text>

                {/* Architectural rooms, corridors and doors */}
                {plan.rooms.map((room) => {
                  const isCirculation = room.kind === 'circulation';
                  const isCore = room.kind === 'core';
                  const labelY = room.y + (isCirculation ? 25 : 26);
                  const numberY = room.y + (isCirculation ? 43 : 42);

                  const isNorthRoom = room.y + room.height <= 284;
                  const isSouthRoom = room.y >= 356;
                  const doorWidth = Math.min(26, room.width * 0.28);

                  return (
                    <g key={room.id} data-plan-room={room.id}>
                      <rect
                        x={room.x}
                        y={room.y}
                        width={room.width}
                        height={room.height}
                        rx={isCirculation ? 4 : 6}
                        fill={roomFill[room.kind]}
                        stroke={roomStroke[room.kind]}
                        strokeWidth={isCirculation ? 1.2 : 1.8}
                        strokeDasharray={isCirculation ? '5 5' : undefined}
                      />
                      {room.kind === 'clinical' && (
                        <rect
                          x={room.x + 2}
                          y={room.y + 2}
                          width={room.width - 4}
                          height={room.height - 4}
                          rx={4}
                          fill={`url(#ward-hatch-f${floor})`}
                          opacity="0.45"
                        />
                      )}

                      {/* Door gaps towards the central corridor / core */}
                      {isNorthRoom && (
                        <>
                          <line
                            x1={room.x + room.width / 2 - doorWidth / 2}
                            y1={room.y + room.height}
                            x2={room.x + room.width / 2 + doorWidth / 2}
                            y2={room.y + room.height}
                            stroke={mapColor('map-floor')}
                            strokeWidth="5"
                          />
                          <path
                            d={`M ${room.x + room.width / 2 - doorWidth / 2} ${room.y + room.height} q ${doorWidth / 2} -${doorWidth / 2} ${doorWidth} 0`}
                            fill="none"
                            stroke={mapColor('map-outline')}
                            strokeWidth="1.2"
                          />
                        </>
                      )}
                      {isSouthRoom && (
                        <>
                          <line
                            x1={room.x + room.width / 2 - doorWidth / 2}
                            y1={room.y}
                            x2={room.x + room.width / 2 + doorWidth / 2}
                            y2={room.y}
                            stroke={mapColor('map-floor')}
                            strokeWidth="5"
                          />
                          <path
                            d={`M ${room.x + room.width / 2 - doorWidth / 2} ${room.y} q ${doorWidth / 2} ${doorWidth / 2} ${doorWidth} 0`}
                            fill="none"
                            stroke={mapColor('map-outline')}
                            strokeWidth="1.2"
                          />
                        </>
                      )}
                      {room.kind === 'entrance' && (
                        <line
                          x1={room.x + room.width}
                          y1={room.y + room.height / 2 - 18}
                          x2={room.x + room.width}
                          y2={room.y + room.height / 2 + 18}
                          stroke={mapColor('map-floor')}
                          strokeWidth="6"
                        />
                      )}
                      {isCore && (
                        <line
                          x1={room.x}
                          y1={room.y + room.height / 2 - 18}
                          x2={room.x}
                          y2={room.y + room.height / 2 + 18}
                          stroke={mapColor('map-floor')}
                          strokeWidth="6"
                        />
                      )}

                      <text
                        x={room.x + room.width / 2}
                        y={labelY}
                        textAnchor="middle"
                        fontSize={isCirculation ? 10 : 11}
                        fontWeight={isCirculation ? 600 : 800}
                        fill={
                          isCirculation
                            ? mapColor('map-muted')
                            : mapColor('text-primary')
                        }
                      >
                        {shortLabel(room.name, Math.max(10, Math.floor(room.width / 6.2)))}
                      </text>
                      {room.number && (
                        <text
                          x={room.x + room.width / 2}
                          y={numberY}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight="700"
                          letterSpacing="0.7"
                          fill={mapColor('map-muted')}
                        >
                          {room.number}
                        </text>
                      )}

                      {isCore && (
                        <g transform={`translate(${room.x + room.width / 2}, ${room.y + room.height / 2 + 8})`} opacity="0.6">
                          {room.name.toLowerCase().includes('stair') ? (
                            <path
                              d="M -14 8 L -14 0 L -8 0 L -8 -6 L -2 -6 L -2 -12 L 4 -12 L 4 8 Z"
                              fill="none"
                              stroke={mapColor('primary')}
                              strokeWidth="1.4"
                            />
                          ) : (
                            <>
                              <rect x="-14" y="-9" width="28" height="20" rx="2" fill="none" stroke={mapColor('primary')} strokeWidth="1.4" />
                              <path d="M -10 -9 L 0 1 L 10 -9" fill="none" stroke={mapColor('primary')} strokeWidth="1.2" />
                            </>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Graph edges — route, open and blocked */}
                {edges.map((edge) => {
                  const from = nodeMap.get(edge.fromNodeId);
                  const to = nodeMap.get(edge.toNodeId);
                  if (!from || !to) return null;

                  const isOnRoute = highlightedEdgeSet.has(edge.id);
                  const isBlocked = edge.isBlocked;
                  const midX = (from.x + to.x) / 2;
                  const midY = (from.y + to.y) / 2;

                  return (
                    <g key={edge.id} data-edge-id={edge.id}>
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={
                          isBlocked
                            ? mapColor('status-danger')
                            : isOnRoute
                              ? mapColor('route-line')
                              : mapColor('map-edge')
                        }
                        strokeWidth={isOnRoute ? 7 : isBlocked ? 5 : 3.5}
                        strokeLinecap="round"
                        strokeDasharray={isBlocked ? '7 7' : undefined}
                        opacity={isOnRoute || isBlocked ? 1 : 0.7}
                        className={cn(isOnRoute && 'animate-dash')}
                      />
                      {isBlocked && (
                        <g transform={`translate(${midX}, ${midY})`}>
                          <rect
                            x="-31"
                            y="-11"
                            width="62"
                            height="22"
                            rx="7"
                            fill={mapColor('status-danger-bg')}
                            stroke={mapColor('status-danger')}
                            strokeWidth="1.4"
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="9.5"
                            fontWeight="800"
                            letterSpacing="0.6"
                            fill={mapColor('status-danger')}
                          >
                            CLOSED
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Navigation nodes and live markers */}
                {nodes.map((node) => {
                  const isStart = node.id === fromNodeId;
                  const isEnd = node.id === toNodeId;
                  const isSelected = node.id === selectedNodeId;
                  const isOnRoute = highlightedNodeSet.has(node.id);
                  const isCorridor = node.type === 'CORRIDOR';
                  const radius = isStart || isEnd ? 15 : isCorridor ? 5 : 10;

                  const fill = isStart
                    ? mapColor('map-start')
                    : isEnd
                      ? mapColor('destination-pin')
                      : node.type === 'ELEVATOR'
                        ? mapColor('primary')
                        : node.type === 'STAIRS'
                          ? mapColor('status-warning')
                          : isOnRoute
                            ? mapColor('route-line')
                            : mapColor('text-primary');

                  return (
                    <g
                      key={node.id}
                      data-node-id={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => onSelectNode?.(node)}
                      onKeyDown={(event) => {
                        if (onSelectNode && (event.key === 'Enter' || event.key === ' ')) {
                          event.preventDefault();
                          onSelectNode(node);
                        }
                      }}
                      role={onSelectNode ? 'button' : undefined}
                      tabIndex={onSelectNode ? 0 : undefined}
                      aria-label={onSelectNode ? `${node.name}, Floor ${node.floor}` : undefined}
                      className={cn(
                        'outline-none',
                        onSelectNode &&
                          'cursor-pointer focus-visible:ring-2 focus-visible:ring-brand-teal',
                      )}
                    >
                      {isSelected && (
                        <circle
                          r={radius + 8}
                          fill="none"
                          stroke={mapColor('primary')}
                          strokeWidth="2.5"
                          strokeDasharray="4 3"
                        />
                      )}
                      {(isStart || isEnd) && (
                        <circle
                          r={radius + 4}
                          fill="none"
                          stroke={
                            isStart
                              ? mapColor('map-start')
                              : mapColor('destination-pin')
                          }
                          strokeWidth="2"
                          opacity="0.25"
                        />
                      )}
                      <circle
                        r={radius}
                        fill={fill}
                        stroke={mapColor('map-floor')}
                        strokeWidth={isStart || isEnd ? 3.5 : 2.4}
                      />
                      {isStart && (
                        <circle r="5" fill={mapColor('map-start-text')} opacity="0.95" />
                      )}
                      {isEnd && (
                        <path
                          d="M 0 -7 L 7 0 L 0 7 L -7 0 Z"
                          fill={mapColor('map-destination-text')}
                          opacity="0.95"
                        />
                      )}

                      {(isStart || isEnd) && (
                        <g transform={`translate(0, ${isStart ? -30 : 30})`}>
                          <rect
                            x={isStart ? -38 : -34}
                            y="-11"
                            width={isStart ? 76 : 68}
                            height="20"
                            rx="6"
                            fill={
                              isStart
                                ? mapColor('map-start')
                                : mapColor('destination-pin')
                            }
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="8.5"
                            fontWeight="800"
                            letterSpacing="0.4"
                            fill={
                              isStart
                                ? mapColor('map-start-text')
                                : mapColor('map-destination-text')
                            }
                          >
                            {isStart ? 'START' : 'DESTINATION'}
                          </text>
                        </g>
                      )}

                      {isSelected && !isStart && !isEnd && (
                        <g transform="translate(0, 25)">
                          <rect x="-32" y="-9" width="64" height="18" rx="5" fill={mapColor('brand-panel')} />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="8"
                            fontWeight="700"
                            fill={mapColor('map-panel-text')}
                          >
                            {shortLabel(node.name, 13)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Scale bar */}
                <g transform="translate(790, 520)" opacity="0.65">
                  <line x1="0" y1="0" x2="100" y2="0" stroke={mapColor('text-primary')} strokeWidth="2" />
                  <line x1="0" y1="-4" x2="0" y2="4" stroke={mapColor('text-primary')} strokeWidth="2" />
                  <line x1="100" y1="-4" x2="100" y2="4" stroke={mapColor('text-primary')} strokeWidth="2" />
                  <text x="50" y="-8" textAnchor="middle" fontSize="8" fontWeight="700" fill={mapColor('text-primary')}>
                    10 m
                  </text>
                </g>
              </svg>
            </TransformComponent>
          </div>
        )}
      </TransformWrapper>
    </div>
  );
}
