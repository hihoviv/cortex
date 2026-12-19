import type { VizId } from '../../types';
import { AnglesViz } from './AnglesViz';
import { AreaViz, ProportionsViz } from './MeasureViz';
import { CoordinateViz, SlopeViz, TransformationsViz } from './PlaneViz';
import { CongruenceViz, SimilarityViz } from './TriangleViz';

export const VIZ: Record<VizId, { title: string; component: () => JSX.Element; description: string }> = {
  angles: { title: 'Angle relationships', component: () => <AnglesViz />, description: 'Rotate a transversal and compare angle pairs — then tilt a line to see the rules break.' },
  similarity: { title: 'Triangle similarity', component: SimilarityViz, description: 'Drag a triangle and scale it; ratios and angles update live.' },
  congruence: { title: 'Congruence: SSA vs SAS', component: CongruenceViz, description: 'Build the ambiguous case where two triangles share SSA measurements.' },
  transformations: { title: 'Transformations', component: TransformationsViz, description: 'Chain reflections, rotations, translations, and dilations on a grid.' },
  slope: { title: 'Slope & intercept', component: SlopeViz, description: 'Drag points or set m and b; see rise, run, and the equation.' },
  coordinate: { title: 'Coordinate geometry', component: CoordinateViz, description: 'Distance, midpoint, and perpendicular slope between two points.' },
  area: { title: 'Area & perimeter', component: AreaViz, description: 'Resize a rectangle; compare covering with going around.' },
  proportions: { title: 'Proportional scaling', component: ProportionsViz, description: 'Adding vs multiplying, and why area scales by k².' },
};

export function Visualization({ id }: { id: VizId }) {
  const V = VIZ[id].component;
  return <V />;
}
