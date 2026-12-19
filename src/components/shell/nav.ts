import { BarChart3, BookOpen, FlaskConical, LayoutDashboard, Library, Network, Route as RouteIcon, Settings, Stethoscope, Target, type LucideIcon } from 'lucide-react';
import type { RouteId } from '../../lib/router';

export const NAV: { id: RouteId; label: string; icon: LucideIcon; group: 'learn' | 'insight' | 'system'; shortcut?: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'learn', shortcut: '1' },
  { id: 'map', label: 'Knowledge Map', icon: Network, group: 'learn', shortcut: '2' },
  { id: 'diagnostics', label: 'Diagnostics', icon: Stethoscope, group: 'learn', shortcut: '3' },
  { id: 'path', label: 'Learning Path', icon: RouteIcon, group: 'learn', shortcut: '4' },
  { id: 'studio', label: 'Study Studio', icon: BookOpen, group: 'learn', shortcut: '5' },
  { id: 'practice', label: 'Practice Arena', icon: Target, group: 'learn', shortcut: '6' },
  { id: 'lab', label: 'Misconception Lab', icon: FlaskConical, group: 'insight', shortcut: '7' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'insight', shortcut: '8' },
  { id: 'library', label: 'Curriculum Library', icon: Library, group: 'system', shortcut: '9' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'system', shortcut: '0' },
];

export const NAV_LABEL = Object.fromEntries(NAV.map((n) => [n.id, n.label])) as Record<RouteId, string>;
