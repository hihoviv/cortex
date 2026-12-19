import type { Concept } from '../../types';

// A small, coherent Modern World History module showing that the engine is
// subject-agnostic: concepts, prerequisites, and misconceptions work the same way.
export const historyConcepts: Concept[] = [
  {
    id: 'hist-causation',
    subject: 'history',
    title: 'Historical Causation',
    summary: 'Causes vs. consequences; long-term causes vs. immediate triggers.',
    explanation:
      'Historians explain events by identifying causes (what led to an event) and consequences (what resulted from it). The same development can be a consequence of one event and a cause of the next — but within a single explanation, the direction matters.\n\nLong-term causes build up over years (for example, rivalries or economic change). An immediate cause, or trigger, is the event that sets things in motion. A trigger alone rarely explains an event; it works because the long-term conditions were already in place.\n\nA sequence is not proof of causation. That one event came before another, or that two trends rose together, does not by itself show that one caused the other — historians look for evidence of a mechanism linking them.',
    keyIdeas: ['Cause → event → consequence.', 'Long-term causes vs. immediate triggers.', 'Sequence or correlation alone is not causation.'],
    prerequisites: [],
    difficulty: 2,
    estMinutes: 12,
    workedExample: {
      problem: 'Classify for World War I: (a) the assassination of Archduke Franz Ferdinand, (b) the alliance system, (c) the Treaty of Versailles.',
      steps: ['(a) The assassination in June 1914 set the crisis in motion → immediate cause (trigger).', '(b) Alliances developed over decades and turned a regional crisis into a wider war → long-term cause.', '(c) The treaty was signed in 1919 after the war → consequence.'],
      answer: '(a) trigger, (b) long-term cause, (c) consequence',
    },
    difficultyNotes: 'Students list events in time order and label everything that happened nearby as a "cause".',
  },
  {
    id: 'hist-sources',
    subject: 'history',
    title: 'Evaluating Sources',
    summary: 'Primary vs. secondary sources; purpose, perspective, and reliability.',
    explanation:
      'A primary source was created during the period being studied (a letter, a treaty, a photograph). A secondary source interprets the past from later on (a textbook, a historian\'s book).\n\nBeing primary does not make a source reliable or unbiased. A wartime propaganda poster is a primary source that intentionally presents one side. Historians ask who made a source, when, for what purpose, and for what audience.\n\nA biased source is still useful: it is excellent evidence of what its creator wanted people to believe.',
    keyIdeas: ['Primary = from the time; secondary = later interpretation.', 'Primary does not mean unbiased.', 'Ask: author, date, purpose, audience.'],
    prerequisites: [],
    difficulty: 2,
    estMinutes: 12,
    workedExample: {
      problem: 'A 1915 British recruitment poster shows German soldiers as monsters. Is it reliable evidence of how German soldiers behaved?',
      steps: ['It is a primary source (made in 1915).', 'Its purpose was to persuade men to enlist, so it exaggerates.', 'It is weak evidence of German conduct but strong evidence of British wartime messaging.'],
      answer: 'Not reliable for German behavior; useful for understanding British propaganda.',
    },
    difficultyNotes: 'Students equate "primary" with "true" because it is first-hand.',
  },
  {
    id: 'hist-industrial',
    subject: 'history',
    title: 'Industrial Revolution',
    summary: 'Mechanized production, urbanization, and new economic power.',
    explanation:
      'Beginning in Britain in the late 1700s, the Industrial Revolution shifted production from hand tools and home workshops to machines and factories, powered first by water and then by coal and steam.\n\nIt drove rapid urbanization, new social classes, and harsh working conditions that later fueled reform movements.\n\nIndustrial nations needed raw materials (cotton, rubber, minerals) and new markets for manufactured goods. That demand is one of the long-term causes of the scramble for colonies in the late 1800s.',
    keyIdeas: ['Machines and factories replaced hand production.', 'Urbanization and new social classes.', 'Created demand for raw materials and markets.'],
    prerequisites: ['hist-causation'],
    difficulty: 2,
    estMinutes: 15,
    workedExample: {
      problem: 'Explain one way industrialization contributed to imperialism.',
      steps: ['Factories needed raw materials such as rubber and cotton.', 'Industrial powers sought territories that could supply them reliably.', 'So industrial demand was a long-term economic cause of colonial expansion.'],
      answer: 'Demand for raw materials and markets pushed expansion.',
    },
    difficultyNotes: 'Students know the facts of industrialization but rarely connect them to later political events.',
  },
  {
    id: 'hist-nationalism',
    subject: 'history',
    title: 'Nationalism in 19th-Century Europe',
    summary: 'National identity, unification movements, and rivalries.',
    explanation:
      'Nationalism is the belief that people who share a language, culture, or history should form their own nation-state. In the 1800s it unified Italy (1861) and Germany (1871).\n\nNationalism also destabilized multi-ethnic empires such as Austria-Hungary and the Ottoman Empire, where groups like the South Slavs sought independence.\n\nCompeting nationalisms raised tensions among the great powers and in the Balkans, where Serbian nationalism clashed with Austria-Hungary.',
    keyIdeas: ['Unified Italy and Germany.', 'Threatened multi-ethnic empires.', 'Balkan nationalism raised great-power tension.'],
    prerequisites: ['hist-causation'],
    difficulty: 2,
    estMinutes: 15,
    workedExample: {
      problem: 'Why was nationalism a threat to Austria-Hungary but a unifying force for Germany?',
      steps: ['Germany\'s many German-speaking states merged into one nation.', 'Austria-Hungary contained many nationalities, each of which could seek its own state.', 'The same idea unified one and threatened to split the other.'],
      answer: 'It unified people with a shared identity and fractured empires containing many identities.',
    },
    difficultyNotes: 'Nationalism is treated as only positive (unification) or only negative (conflict) rather than context-dependent.',
  },
  {
    id: 'hist-imperialism',
    subject: 'history',
    title: 'New Imperialism',
    summary: 'The late-1800s scramble for colonies and great-power competition.',
    explanation:
      'Between about 1870 and 1914, European powers, the United States, and Japan rapidly expanded their empires. At the Berlin Conference (1884–85), European states set rules for claiming African territory without African participation.\n\nMotives included economic demand from industry, strategic naval bases, national prestige, and ideologies of racial superiority used to justify control.\n\nCompetition for colonies created crises between powers — such as the Moroccan Crises of 1905 and 1911 — that hardened rivalries before 1914.',
    keyIdeas: ['Rapid expansion c. 1870–1914.', 'Economic, strategic, nationalist, and ideological motives.', 'Colonial rivalries raised tension among European powers.'],
    prerequisites: ['hist-industrial'],
    difficulty: 3,
    estMinutes: 15,
    workedExample: {
      problem: 'How did imperial rivalry contribute to tension before WWI?',
      steps: ['Powers competed for the same territories, e.g. Morocco.', 'Crises in 1905 and 1911 pushed Britain and France closer together against Germany.', 'This hardened the alliance blocs.'],
      answer: 'Colonial crises deepened rivalries and alliances.',
    },
    difficultyNotes: 'Students reduce imperialism to a single motive.',
  },
  {
    id: 'hist-ww1-causes',
    subject: 'history',
    title: 'Causes of World War I',
    summary: 'Militarism, alliances, imperialism, nationalism, and the 1914 trigger.',
    explanation:
      'Historians often summarize the long-term causes of World War I as militarism (arms races, especially the Anglo-German naval race), alliances (the Triple Entente and Triple Alliance), imperialism (colonial rivalry), and nationalism.\n\nThe immediate trigger was the assassination of Archduke Franz Ferdinand of Austria-Hungary by Gavrilo Princip, a Bosnian Serb, in Sarajevo on 28 June 1914. Austria-Hungary\'s ultimatum to Serbia, Russia\'s mobilization, and Germany\'s war plans turned a regional crisis into a continental war within weeks.\n\nHistorians still debate how to weigh these causes and how much responsibility each government bears.',
    keyIdeas: ['Long-term: militarism, alliances, imperialism, nationalism.', 'Trigger: assassination in Sarajevo, June 1914.', 'Alliances and mobilization plans spread the conflict.'],
    prerequisites: ['hist-imperialism', 'hist-nationalism'],
    difficulty: 3,
    estMinutes: 20,
    workedExample: {
      problem: 'Why did a single assassination lead to a war involving most of Europe?',
      steps: ['Austria-Hungary blamed Serbia and issued an ultimatum.', 'Russia backed Serbia; Germany backed Austria-Hungary; France was allied with Russia.', 'Mobilization plans and alliances pulled the great powers in one after another.'],
      answer: 'Long-term alliances and militarism turned a regional crisis into a general war.',
    },
    difficultyNotes: 'The trigger is often mistaken for the whole explanation.',
  },
  {
    id: 'hist-ww1-consequences',
    subject: 'history',
    title: 'Consequences of World War I',
    summary: 'Treaty of Versailles, collapse of empires, and seeds of future conflict.',
    explanation:
      'The war ended in November 1918. The Treaty of Versailles (1919) required Germany to accept responsibility for the war (the "war guilt" clause), pay reparations, reduce its military, and give up territory and colonies.\n\nThe Russian, Austro-Hungarian, German, and Ottoman empires collapsed, and new states such as Poland, Czechoslovakia, and Yugoslavia formed. The League of Nations was created to prevent future wars.\n\nResentment of the treaty in Germany, combined with later economic crises, became one of several causes of World War II. Note the direction: Versailles is a consequence of WWI and a cause of later events.',
    keyIdeas: ['Treaty of Versailles: war guilt, reparations, disarmament, territorial losses.', 'Four empires collapsed; new nation-states formed.', 'Consequences of one war became causes of the next.'],
    prerequisites: ['hist-ww1-causes'],
    difficulty: 3,
    estMinutes: 18,
    workedExample: {
      problem: 'Is the Treaty of Versailles a cause or a consequence of WWI?',
      steps: ['It was signed in 1919, after the fighting ended.', 'It resulted from the war\'s outcome.', 'So it is a consequence of WWI (and later a contributing cause of WWII).'],
      answer: 'A consequence of WWI.',
    },
    difficultyNotes: 'Because Versailles is discussed alongside WWI\'s causes in many textbooks, students misplace it on the timeline.',
  },
];
