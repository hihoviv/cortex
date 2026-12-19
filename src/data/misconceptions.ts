import type { Misconception } from '../types';

export const misconceptions: Misconception[] = [
  // ── Geometry ────────────────────────────────────────────────────────────
  {
    id: 'mc-corr-vs-alt',
    name: 'Corresponding ↔ alternate interior mix-up',
    conceptId: 'geo-parallel',
    description:
      'Treats corresponding angles and alternate interior angles as interchangeable names, so the right relationship is chosen for the wrong reason — and the wrong pair gets picked when the diagram is rotated.',
    correctExplanation:
      'Corresponding angles occupy the same position at each intersection (e.g. both upper-right). Alternate interior angles are both between the parallel lines but on opposite sides of the transversal. Both pairs happen to be equal, which is why the names get blurred — but identifying the pair by position is what lets you find the right angle in an unfamiliar diagram.',
    activity: {
      title: 'Position sort',
      steps: [
        'Open the angle explorer and select "Corresponding". Notice both highlighted angles sit in the same corner of their intersection.',
        'Switch to "Alternate interior". Both angles are inside the parallel lines, one on each side of the transversal.',
        'Rotate the transversal. Say out loud the position of each highlighted angle ("upper-right at the top line, upper-right at the bottom line").',
        'Answer the review question without looking at the labels.',
      ],
      vizId: 'angles',
    },
    reviewQuestionId: 'q-par-4',
    contrast: ['Corresponding: same corner', 'Alternate interior: inside, opposite sides'],
  },
  {
    id: 'mc-cointerior-equal',
    name: 'Co-interior angles assumed equal',
    conceptId: 'geo-parallel',
    description: 'Assumes every angle pair formed by parallel lines is equal, including co-interior (same-side interior) angles.',
    correctExplanation:
      'Co-interior angles are supplementary: they add to 180°. One is acute and the other obtuse unless both are 90°. A quick check: if the two angles look different in size, they cannot both be equal.',
    activity: {
      title: 'Sum check',
      steps: ['In the angle explorer, select "Co-interior".', 'Drag the transversal and watch the two measures. Their sum stays 180°.', 'Find the one position where they are equal (both 90°).'],
      vizId: 'angles',
    },
    reviewQuestionId: 'q-par-3',
    contrast: ['Equal pairs: corresponding, alternate', 'Supplementary pair: co-interior'],
  },
  {
    id: 'mc-area-perimeter',
    name: 'Area and perimeter confused',
    conceptId: 'geo-area-perimeter',
    description: 'Computes perimeter when area is asked for (or the reverse), usually by applying a remembered formula without asking what is being measured.',
    correctExplanation:
      'Perimeter measures a boundary (fencing, trim, a border) in linear units. Area measures covered surface (carpet, paint, soil) in square units. Ask first: "Am I going around the shape, or covering it?"',
    activity: {
      title: 'Around vs. covering',
      steps: ['Open the area explorer and resize the rectangle.', 'Keep the perimeter fixed at 20 and find the largest and smallest areas.', 'For each of three real-world tasks, decide "around" or "covering" before computing.'],
      vizId: 'area',
    },
    reviewQuestionId: 'q-ap-2',
    contrast: ['Perimeter: around (units)', 'Area: covering (units²)'],
  },
  {
    id: 'mc-scale-area',
    name: 'Area scales like length',
    conceptId: 'geo-dilations',
    description: 'Believes that multiplying lengths by k multiplies area by k as well.',
    correctExplanation:
      'Area has two dimensions, and both are multiplied by k, so area is multiplied by k × k = k². Doubling the sides of a square makes four copies of the original fit inside.',
    activity: {
      title: 'Count the copies',
      steps: ['In the proportion explorer, set the scale factor to 2.', 'Count how many original rectangles fit in the enlargement.', 'Repeat with factor 3 and predict before checking.'],
      vizId: 'proportions',
    },
    reviewQuestionId: 'q-dil-2',
  },
  {
    id: 'mc-sim-position',
    name: 'Sides matched by position, not correspondence',
    conceptId: 'geo-similarity',
    description: 'Pairs sides of similar triangles by where they appear on the page (left with left, bottom with bottom) instead of by corresponding angles.',
    correctExplanation:
      'Corresponding sides are opposite equal angles. Use the similarity statement (△ABC ~ △DEF means A↔D, B↔E, C↔F) or match the angles first, then pair the sides opposite them — regardless of how the triangles are drawn.',
    activity: {
      title: 'Angles first',
      steps: ['In the similarity explorer, rotate the second triangle.', 'Mark the matching angles before looking at sides.', 'Pair each side with the side opposite its matching angle and check the ratios are equal.'],
      vizId: 'similarity',
    },
    reviewQuestionId: 'q-sim-3',
  },
  {
    id: 'mc-ssa',
    name: 'SSA treated as a congruence test',
    conceptId: 'geo-congruence',
    description: 'Believes two sides and a non-included angle are enough to prove triangles congruent.',
    correctExplanation:
      'With SSA, the side opposite the given angle can often swing into two different positions, giving two different triangles that share all three measurements. Valid tests are SSS, SAS (angle between the sides), ASA, and AAS.',
    activity: {
      title: 'Build the ambiguous case',
      steps: ['Open the congruence explorer and choose SSA.', 'Shorten the swinging side until two triangles appear.', 'Compare the two triangles: same SSA measurements, different shapes.'],
      vizId: 'congruence',
    },
    reviewQuestionId: 'q-con-2',
  },
  {
    id: 'mc-reflect-axis',
    name: 'Reflection changes the wrong coordinate',
    conceptId: 'geo-transformations',
    description: 'When reflecting across the x-axis, negates x (or across the y-axis, negates y).',
    correctExplanation:
      'Reflecting across the x-axis flips a point up or down, so only its vertical position (y) changes sign: (x, y) → (x, −y). Across the y-axis, points flip left or right, so x changes sign.',
    activity: {
      title: 'Watch the mirror',
      steps: ['In the transformations explorer, reflect the shape across the x-axis.', 'Track one vertex: which coordinate changed?', 'Predict the result for the y-axis before pressing it.'],
      vizId: 'transformations',
    },
    reviewQuestionId: 'q-tr-1',
  },
  {
    id: 'mc-pythag-hyp',
    name: 'Hypotenuse treated as a leg',
    conceptId: 'geo-pythagorean',
    description: 'Adds the squares of the two given sides even when one of them is the hypotenuse.',
    correctExplanation:
      'c in a² + b² = c² is always the hypotenuse — the side opposite the right angle and the longest side. If the hypotenuse is given, the missing side is a leg: subtract, b² = c² − a².',
    activity: {
      title: 'Find c first',
      steps: ['Before any calculation, mark the right angle and the side opposite it.', 'Check: is the missing side the longest side? If not, you will subtract.', 'Estimate: the answer must be shorter than the hypotenuse.'],
    },
    reviewQuestionId: 'q-py-2',
  },
  {
    id: 'mc-diameter-radius',
    name: 'Diameter used as radius',
    conceptId: 'geo-circles',
    description: 'Substitutes the diameter directly into πr².',
    correctExplanation: 'The radius is half the diameter. Using d in πr² gives (2r)²π = 4πr², four times the true area.',
    activity: {
      title: 'Halve first',
      steps: ['Underline whether the problem gives r or d.', 'If it gives d, write r = d/2 before anything else.', 'Compare your answer with the area of the square around the circle (d²); a circle\'s area is about 78 % of it.'],
    },
    reviewQuestionId: 'q-cir-1',
  },
  {
    id: 'mc-necessary-sufficient',
    name: 'Necessary condition treated as sufficient',
    conceptId: 'geo-logic',
    description: 'Assumes that because q always follows from p, p must follow from q — i.e. accepts the converse automatically.',
    correctExplanation:
      '"If p, then q" makes p sufficient and q necessary. A necessary condition is required but may not be enough: every square is a rectangle, but a rectangle need not be a square. Look for a counterexample before accepting a converse.',
    activity: {
      title: 'Counterexample hunt',
      steps: ['Take "If it is a square, then it is a rectangle."', 'Write the converse and try to find a shape that breaks it.', 'Restate the original using "necessary" and "sufficient".'],
    },
    reviewQuestionId: 'q-log-2',
  },
  // ── Algebra ─────────────────────────────────────────────────────────────
  {
    id: 'mc-distribute-first',
    name: 'Distributes to the first term only',
    conceptId: 'alg-distributive',
    description: 'Multiplies the outside factor by the first term in the parentheses but not the others: a(b + c) → ab + c.',
    correctExplanation:
      'The factor multiplies every term inside. An area model shows why: a rectangle of width a and length (b + c) splits into ab and ac — both parts have width a.',
    activity: {
      title: 'Area model',
      steps: ['Draw a rectangle with width 3 and length (x + 4).', 'Split it at x and label both parts.', 'Write the area of each part, then the total.'],
    },
    reviewQuestionId: 'q-dist-1',
  },
  {
    id: 'mc-negative-distribute',
    name: 'Sign dropped when distributing a negative',
    conceptId: 'alg-distributive',
    description: 'Distributes a negative factor but does not change the sign of the later terms: −(x − 3) → −x − 3.',
    correctExplanation: 'A negative outside multiplies each term, so (−1)(−3) = +3. −(x − 3) = −x + 3.',
    activity: {
      title: 'Check with a number',
      steps: ['Pick x = 10 and evaluate −(x − 3) directly: −7.', 'Evaluate both −x − 3 and −x + 3 at x = 10.', 'Only one matches; use number checks whenever a negative is distributed.'],
    },
    reviewQuestionId: 'q-dist-3',
  },
  {
    id: 'mc-inverse-op',
    name: 'Wrong inverse operation',
    conceptId: 'alg-equations',
    description: 'Moves a term across the equals sign without applying the inverse operation, e.g. 3x + 5 = 20 → 3x = 25.',
    correctExplanation: 'To undo "+5", subtract 5 from both sides: 3x = 15. Moving a term means applying the opposite operation to both sides, not just relocating it.',
    activity: {
      title: 'Balance scale',
      steps: ['Write each step as "both sides minus 5" instead of "move the 5".', 'Check your solution in the original equation.', 'Try two more equations narrating each inverse operation.'],
    },
    reviewQuestionId: 'q-eq-1',
  },
  {
    id: 'mc-ineq-flip',
    name: 'Inequality not reversed for a negative',
    conceptId: 'alg-inequalities',
    description: 'Divides or multiplies an inequality by a negative number without reversing the symbol.',
    correctExplanation:
      'Multiplying by a negative reflects numbers across zero and reverses their order (2 < 5 but −2 > −5), so the inequality symbol must flip.',
    activity: {
      title: 'Test a value',
      steps: ['Solve −2x < 8 both ways: x < −4 and x > −4.', 'Test x = 0 in the original. Which solution includes it?', 'State the rule in your own words.'],
    },
    reviewQuestionId: 'q-ineq-1',
  },
  {
    id: 'mc-additive-proportion',
    name: 'Additive reasoning in proportions',
    conceptId: 'alg-proportions',
    description:
      'Scales a ratio by adding the same amount to both quantities rather than multiplying both by the same factor (e.g. 3:4 → 6:7 because "both went up by 3").',
    correctExplanation:
      'Proportional quantities grow by the same factor, not the same amount. If 4 becomes 8 (×2), then 3 must become 6 (×2). Adding equal amounts changes the shape of a figure or the taste of a recipe — the ratio is no longer the same.',
    activity: {
      title: 'Stretch the photo',
      steps: [
        'Open the proportion explorer and compare "add" vs. "multiply" scaling.',
        'Add 4 to both sides of a 2 × 6 photo and look at the shape.',
        'Multiply both sides by the same factor and compare the side ratio.',
        'Write the rule: matching parts are multiplied by one scale factor.',
      ],
      vizId: 'proportions',
    },
    reviewQuestionId: 'q-prop-2',
    contrast: ['Additive: +3 to both', 'Multiplicative: ×2 to both'],
  },
  {
    id: 'mc-linear-proportional',
    name: 'Every line assumed proportional',
    conceptId: 'alg-proportional',
    description: 'Treats any straight-line relationship as proportional, even when it does not pass through the origin.',
    correctExplanation: 'Proportional means y/x is constant, which forces the graph through (0, 0). y = 2x + 3 is linear, but doubling x does not double y.',
    activity: {
      title: 'Ratio test',
      steps: ['In the slope explorer set b = 3.', 'Compute y/x for x = 1, 2, 4.', 'Set b = 0 and repeat. Which gives a constant ratio?'],
      vizId: 'slope',
    },
    reviewQuestionId: 'q-pr-2',
  },
  {
    id: 'mc-slope-inverted',
    name: 'Slope computed as run over rise',
    conceptId: 'alg-slope',
    description: 'Divides the horizontal change by the vertical change, producing the reciprocal of the slope.',
    correctExplanation: 'Slope is vertical change over horizontal change: Δy/Δx. It answers "how much does y change for each step in x?"',
    activity: {
      title: 'Rise first',
      steps: ['In the slope explorer drag the two points and watch the rise/run triangle.', 'Say "up (or down) first, then across".', 'Check: a steep line should have a large |m|.'],
      vizId: 'slope',
    },
    reviewQuestionId: 'q-slope-1',
  },
  {
    id: 'mc-slope-order',
    name: 'Inconsistent subtraction order',
    conceptId: 'alg-slope',
    description: 'Subtracts y-values in one order and x-values in the other, producing the opposite sign.',
    correctExplanation: 'Use the same point first in both the numerator and denominator: (y₂ − y₁)/(x₂ − x₁). Mixing the order flips the sign.',
    activity: {
      title: 'Label the points',
      steps: ['Label one point "1" and the other "2" before computing.', 'Write both differences as "2 minus 1".', 'Check the sign against the graph: rising or falling?'],
      vizId: 'slope',
    },
    reviewQuestionId: 'q-slope-2',
  },
  {
    id: 'mc-intercept-slope',
    name: 'Slope and intercept swapped',
    conceptId: 'alg-slope-intercept',
    description: 'In y = mx + b, identifies the constant term as the slope (often when the equation is written as y = b + mx).',
    correctExplanation: 'The slope is the coefficient multiplying x, wherever it appears. The constant term is the y-intercept — the value of y when x = 0.',
    activity: {
      title: 'Set x = 0',
      steps: ['For y = 4 + 3x, substitute x = 0. That output is the intercept.', 'Increase x by 1. How much does y change? That is the slope.', 'Check in the slope explorer.'],
      vizId: 'slope',
    },
    reviewQuestionId: 'q-si-1',
  },
  // ── History ─────────────────────────────────────────────────────────────
  {
    id: 'mc-sequence-causation',
    name: 'Sequence or correlation taken as causation',
    conceptId: 'hist-causation',
    description: 'Concludes that because one event came before another, or two trends rose together, the first must have caused the second.',
    correctExplanation:
      'Timing and correlation can suggest a link, but causation needs a mechanism supported by evidence — how did A actually bring about B? Other factors may have caused both.',
    activity: {
      title: 'Find the mechanism',
      steps: ['Take two events that happened in sequence.', 'Write the specific way the first could have produced the second.', 'Name one piece of evidence that would support (or undermine) that link.'],
    },
    reviewQuestionId: 'q-cau-3',
  },
  {
    id: 'mc-cause-consequence',
    name: 'Causes and consequences reversed',
    conceptId: 'hist-causation',
    description: 'Labels a result of an event as one of its causes (or a cause as a result), usually because the two are discussed together.',
    correctExplanation:
      'A cause must come before the event it helps explain; a consequence comes after and results from it. Anchor each item on a timeline before classifying it.',
    activity: {
      title: 'Timeline anchor',
      steps: ['Place WWI (1914–1918) on a timeline.', 'Place each item: alliances, assassination, Versailles, League of Nations.', 'Everything after November 1918 cannot be a cause of the war.'],
    },
    reviewQuestionId: 'q-ww1c-1',
  },
  {
    id: 'mc-primary-reliable',
    name: 'Primary sources assumed unbiased',
    conceptId: 'hist-sources',
    description: 'Treats any primary source as automatically accurate because it was created at the time.',
    correctExplanation:
      'Primary sources are first-hand, not neutral. Every source has an author with a purpose and an audience. Biased sources are still valuable — as evidence of a perspective.',
    activity: {
      title: 'Source card',
      steps: ['For a wartime poster, write its author, date, purpose, and audience.', 'List one thing it is good evidence for and one thing it is weak evidence for.'],
    },
    reviewQuestionId: 'q-src-1',
  },
];

export const misconceptionById: Record<string, Misconception> = Object.fromEntries(
  misconceptions.map((m) => [m.id, m]),
);
