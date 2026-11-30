export interface PlantUmlRenderResult {
  svg: string;
  diagramType: 'sequence' | 'component' | 'class';
}

interface SequenceMessage {
  from: string;
  to: string;
  label: string;
  dashed: boolean;
  asyncArrow: boolean;
  group?: string;
}

interface ComponentEdge {
  from: string;
  to: string;
  label: string;
  dashed: boolean;
}

interface ClassDef {
  name: string;
  members: string[];
}

interface ClassEdge {
  from: string;
  to: string;
  relation: 'inherit' | 'compose' | 'aggregate' | 'assoc';
  label: string;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanLabel(raw: string): string {
  return raw.trim().replace(/^"(.*)"$/, '$1').replace(/^\[(.*)\]$/, '$1');
}

function parseSequence(lines: string[], title?: string): string {
  const participants: string[] = [];
  const participantKinds = new Map<string, 'participant' | 'actor' | 'database'>();
  const participantLabels = new Map<string, string>();
  const messages: SequenceMessage[] = [];
  let activeGroup: string | undefined;

  const ensureParticipant = (name: string) => {
    const id = cleanLabel(name);
    if (!participants.includes(id)) {
      participants.push(id);
      if (!participantLabels.has(id)) {
        participantLabels.set(id, id);
      }
      if (!participantKinds.has(id)) {
        participantKinds.set(id, 'participant');
      }
    }
    return id;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("'") || line.startsWith('@') || line.startsWith('title ')) continue;

    const decl = line.match(/^(participant|actor|database|entity|boundary|control)\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?/i);
    if (decl) {
      const kindRaw = decl[1].toLowerCase();
      const label = decl[2] || decl[3];
      const alias = decl[4] || label;
      const kind: 'participant' | 'actor' | 'database' =
        kindRaw === 'actor' ? 'actor' : kindRaw === 'database' ? 'database' : 'participant';
      participantKinds.set(alias, kind);
      participantLabels.set(alias, label);
      ensureParticipant(alias);
      continue;
    }

    const groupMatch = line.match(/^(alt|opt|loop|group)\s+(.+)$/i);
    if (groupMatch) {
      activeGroup = `${groupMatch[1].toUpperCase()}: ${groupMatch[2]}`;
      continue;
    }
    if (/^else\b/i.test(line)) {
      activeGroup = `ELSE: ${line.replace(/^else\s*/i, '') || 'fallback'}`;
      continue;
    }
    if (/^end\b/i.test(line)) {
      activeGroup = undefined;
      continue;
    }

    const msgMatch = line.match(
      /^("[^"]+"|[\w.\-[\]]+)\s*(-->>|->>|-->|->|<--|<-)\s*("[^"]+"|[\w.\-[\]]+)\s*(?::\s*(.*))?$/
    );
    if (msgMatch) {
      const rawFrom = msgMatch[1];
      const arrow = msgMatch[2];
      const rawTo = msgMatch[3];
      const label = (msgMatch[4] || '').trim();
      const reverse = arrow.startsWith('<');
      const from = ensureParticipant(reverse ? rawTo : rawFrom);
      const to = ensureParticipant(reverse ? rawFrom : rawTo);
      messages.push({
        from,
        to,
        label,
        dashed: arrow.includes('--'),
        asyncArrow: arrow.includes('>>'),
        group: activeGroup,
      });
    }
  }

  if (participants.length === 0) {
    participants.push('Client', 'Service');
  }

  const colSpacing = 175;
  const sidePad = 84;
  const topOffset = title ? 56 : 24;
  const boxHeight = 38;
  const rowHeight = 52;
  const width = Math.max(420, sidePad * 2 + (participants.length - 1) * colSpacing);
  const startY = topOffset + boxHeight + 28;
  const endY = startY + Math.max(1, messages.length) * rowHeight + 24;
  const height = endY + boxHeight + 24;

  const xOf = (id: string) => sidePad + participants.indexOf(id) * colSpacing;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="PlantUML Sequence Diagram">`
  );
  parts.push(`<defs>
    <marker id="puml-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e293b"/>
    </marker>
    <marker id="puml-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="#1e293b" stroke-width="1.6"/>
    </marker>
  </defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#ffffff"/>`);

  if (title) {
    parts.push(
      `<text x="${width / 2}" y="28" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700" fill="#0f172a">${esc(
        title
      )}</text>`
    );
  }

  // Lifelines
  for (const p of participants) {
    const x = xOf(p);
    parts.push(
      `<line x1="${x}" y1="${topOffset + boxHeight}" x2="${x}" y2="${endY}" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="5 4"/>`
    );
  }

  // Participant boxes (top and bottom)
  for (const p of participants) {
    const x = xOf(p);
    const label = participantLabels.get(p) || p;
    const boxW = Math.min(156, Math.max(96, label.length * 8 + 26));
    const kind = participantKinds.get(p);
    const fill = kind === 'database' ? '#eff6ff' : kind === 'actor' ? '#f8fafc' : '#f1f5f9';
    const stroke = kind === 'database' ? '#3b82f6' : '#64748b';

    for (const y of [topOffset, endY]) {
      parts.push(
        `<rect x="${x - boxW / 2}" y="${y}" width="${boxW}" height="${boxHeight}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>`
      );
      parts.push(
        `<text x="${x}" y="${y + 23}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12.5" font-weight="600" fill="#0f172a">${esc(
          label
        )}</text>`
      );
    }
  }

  // Messages
  let lastGroup: string | undefined;
  messages.forEach((msg, idx) => {
    const y = startY + idx * rowHeight + 18;
    const x1 = xOf(msg.from);
    const x2 = xOf(msg.to);

    if (msg.group && msg.group !== lastGroup) {
      parts.push(
        `<rect x="16" y="${y - 26}" width="${width - 32}" height="18" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`
      );
      parts.push(
        `<text x="24" y="${y - 13}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" fill="#334155">${esc(
          msg.group
        )}</text>`
      );
    }
    lastGroup = msg.group;

    const dash = msg.dashed ? ' stroke-dasharray="6 4"' : '';
    const marker = msg.asyncArrow ? 'url(#puml-open)' : 'url(#puml-arrow)';

    if (x1 === x2) {
      parts.push(
        `<path d="M ${x1} ${y - 6} H ${x1 + 42} V ${y + 14} H ${x1 + 4}" fill="none" stroke="#1e293b" stroke-width="1.5"${dash} marker-end="${marker}"/>`
      );
      if (msg.label) {
        parts.push(
          `<text x="${x1 + 48}" y="${y + 7}" font-family="Plus Jakarta Sans, sans-serif" font-size="12" fill="#1e293b">${esc(
            msg.label
          )}</text>`
        );
      }
    } else {
      const dir = x2 > x1 ? 1 : -1;
      parts.push(
        `<line x1="${x1}" y1="${y}" x2="${x2 - dir * 4}" y2="${y}" stroke="#1e293b" stroke-width="1.5"${dash} marker-end="${marker}"/>`
      );
      if (msg.label) {
        const midX = (x1 + x2) / 2;
        const labelW = Math.min(220, msg.label.length * 6.8 + 14);
        parts.push(
          `<rect x="${midX - labelW / 2}" y="${y - 19}" width="${labelW}" height="16" rx="3" fill="#ffffff"/>`
        );
        parts.push(
          `<text x="${midX}" y="${y - 7}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" fill="#0f172a">${esc(
            msg.label
          )}</text>`
        );
      }
    }
  });

  parts.push('</svg>');
  return parts.join('\n');
}

function parseClassDiagram(lines: string[], title?: string): string {
  const classes = new Map<string, ClassDef>();
  const edges: ClassEdge[] = [];
  let currentClass: ClassDef | null = null;

  const ensureClass = (name: string) => {
    const clean = cleanLabel(name);
    if (!classes.has(clean)) {
      classes.set(clean, { name: clean, members: [] });
    }
    return classes.get(clean)!;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("'") || line.startsWith('@') || line.startsWith('title ')) continue;

    if (currentClass) {
      if (line === '}') {
        currentClass = null;
      } else {
        currentClass.members.push(line);
      }
      continue;
    }

    const classStart = line.match(/^(?:class|interface|abstract\s+class)\s+(\w+)\s*\{?$/i);
    if (classStart) {
      const cls = ensureClass(classStart[1]);
      if (line.endsWith('{')) {
        currentClass = cls;
      }
      continue;
    }

    const rel = line.match(/^(\w+)\s*(<\|--|\*--|o--|-->|\.\.>)\s*(\w+)\s*(?::\s*(.*))?$/);
    if (rel) {
      ensureClass(rel[1]);
      ensureClass(rel[3]);
      const op = rel[2];
      const relation: ClassEdge['relation'] =
        op === '<|--' ? 'inherit' : op === '*--' ? 'compose' : op === 'o--' ? 'aggregate' : 'assoc';
      edges.push({
        from: rel[1],
        to: rel[3],
        relation,
        label: (rel[4] || '').trim(),
      });
    }
  }

  const classList = Array.from(classes.values());
  const cols = Math.min(3, Math.max(1, classList.length));
  const boxW = 210;
  const gapX = 56;
  const gapY = 54;
  const padX = 40;
  const topY = title ? 54 : 26;

  const positions = new Map<string, { x: number; y: number; h: number }>();
  let maxRowH = 0;
  let maxY = topY;

  classList.forEach((cls, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    if (col === 0 && idx > 0) {
      maxY += maxRowH + gapY;
      maxRowH = 0;
    }
    const h = 40 + Math.max(1, cls.members.length) * 19 + 12;
    maxRowH = Math.max(maxRowH, h);
    positions.set(cls.name, {
      x: padX + col * (boxW + gapX),
      y: maxY,
      h,
    });
  });

  const width = padX * 2 + cols * boxW + Math.max(0, cols - 1) * gapX;
  const height = maxY + maxRowH + 36;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="PlantUML Class Diagram">`
  );
  parts.push(`<defs>
    <marker id="puml-cls-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e293b"/>
    </marker>
  </defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#ffffff"/>`);

  if (title) {
    parts.push(
      `<text x="${width / 2}" y="28" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700" fill="#0f172a">${esc(
        title
      )}</text>`
    );
  }

  for (const edge of edges) {
    const a = positions.get(edge.from);
    const b = positions.get(edge.to);
    if (!a || !b) continue;
    const x1 = a.x + boxW / 2;
    const y1 = a.y + a.h / 2;
    const x2 = b.x + boxW / 2;
    const y2 = b.y + b.h / 2;
    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="1.4" marker-end="url(#puml-cls-arrow)"/>`
    );
    if (edge.label) {
      parts.push(
        `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" fill="#334155">${esc(
          edge.label
        )}</text>`
      );
    }
  }

  for (const cls of classList) {
    const pos = positions.get(cls.name)!;
    parts.push(
      `<rect x="${pos.x}" y="${pos.y}" width="${boxW}" height="${pos.h}" rx="7" fill="#ffffff" stroke="#334155" stroke-width="1.3"/>`
    );
    parts.push(
      `<rect x="${pos.x}" y="${pos.y}" width="${boxW}" height="32" rx="7" fill="#f1f5f9"/>`
    );
    parts.push(
      `<line x1="${pos.x}" y1="${pos.y + 32}" x2="${pos.x + boxW}" y2="${pos.y + 32}" stroke="#cbd5e1" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${pos.x + boxW / 2}" y="${pos.y + 21}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12.5" font-weight="700" fill="#0f172a">${esc(
        cls.name
      )}</text>`
    );
    const members = cls.members.length > 0 ? cls.members : ['(fields)'];
    members.forEach((m, i) => {
      parts.push(
        `<text x="${pos.x + 12}" y="${pos.y + 52 + i * 19}" font-family="JetBrains Mono, monospace" font-size="11" fill="#334155">${esc(
          m.slice(0, 26)
        )}</text>`
      );
    });
  }

  parts.push('</svg>');
  return parts.join('\n');
}

function parseComponentDiagram(lines: string[], title?: string): string {
  const nodes = new Map<string, { id: string; label: string; kind: 'component' | 'database' | 'node' }>();
  const edges: ComponentEdge[] = [];

  const registerNode = (rawId: string, label?: string, kind: 'component' | 'database' | 'node' = 'component') => {
    const id = cleanLabel(rawId);
    if (!nodes.has(id)) {
      nodes.set(id, { id, label: label || id, kind });
    }
    return id;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("'") || line.startsWith('@') || line.startsWith('title ') || line === '{' || line === '}') {
      continue;
    }

    const compDecl = line.match(/^(?:component|database|node|cloud|queue)\s+(?:\[([^\]]+)\]|"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?/i);
    if (compDecl && !line.includes('->') && !line.includes('..>')) {
      const label = compDecl[1] || compDecl[2] || compDecl[3];
      const alias = compDecl[4] || label;
      const kind = line.toLowerCase().startsWith('database')
        ? 'database'
        : line.toLowerCase().startsWith('node')
        ? 'node'
        : 'component';
      registerNode(alias, label, kind);
      continue;
    }

    const edgeMatch = line.match(
      /^(\[[^\]]+\]|"[^"]+"|\([^\)]+\)|\w+)\s*(\.\.>|\.\.->|-->|->)\s*(\[[^\]]+\]|"[^"]+"|\([^\)]+\)|\w+)\s*(?::\s*(.*))?$/
    );
    if (edgeMatch) {
      const from = registerNode(edgeMatch[1]);
      const to = registerNode(edgeMatch[3]);
      edges.push({
        from,
        to,
        label: (edgeMatch[4] || '').trim(),
        dashed: edgeMatch[2].includes('..'),
      });
    }
  }

  const nodeIds = Array.from(nodes.keys());
  if (nodeIds.length === 0) {
    registerNode('Source', 'Markdown Source', 'component');
    registerNode('Preview', 'Rendered Preview', 'component');
    edges.push({ from: 'Source', to: 'Preview', label: 'render', dashed: false });
  }

  // Topological level layering
  const levels = new Map<string, number>();
  for (const id of nodes.keys()) levels.set(id, 0);
  for (let i = 0; i < nodes.size; i++) {
    for (const e of edges) {
      const lFrom = levels.get(e.from) ?? 0;
      const lTo = levels.get(e.to) ?? 0;
      if (lTo <= lFrom) {
        levels.set(e.to, lFrom + 1);
      }
    }
  }

  const layers = new Map<number, string[]>();
  for (const [id, lvl] of levels.entries()) {
    const arr = layers.get(lvl) ?? [];
    arr.push(id);
    layers.set(lvl, arr);
  }

  const maxPerLayer = Math.max(...Array.from(layers.values()).map((a) => a.length), 1);
  const boxW = 164;
  const boxH = 44;
  const gapX = 52;
  const gapY = 66;
  const padX = 40;
  const topY = title ? 56 : 28;

  const width = Math.max(420, padX * 2 + maxPerLayer * boxW + (maxPerLayer - 1) * gapX);
  const sortedLevels = Array.from(layers.keys()).sort((a, b) => a - b);
  const height = topY + sortedLevels.length * (boxH + gapY) + 12;

  const coords = new Map<string, { x: number; y: number }>();
  sortedLevels.forEach((lvl, rowIdx) => {
    const items = layers.get(lvl) ?? [];
    const totalRowW = items.length * boxW + (items.length - 1) * gapX;
    const startX = (width - totalRowW) / 2;
    const y = topY + rowIdx * (boxH + gapY);
    items.forEach((id, colIdx) => {
      coords.set(id, { x: startX + colIdx * (boxW + gapX), y });
    });
  });

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="PlantUML Component Diagram">`
  );
  parts.push(`<defs>
    <marker id="puml-comp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>
    </marker>
  </defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#ffffff"/>`);

  if (title) {
    parts.push(
      `<text x="${width / 2}" y="28" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700" fill="#0f172a">${esc(
        title
      )}</text>`
    );
  }

  for (const edge of edges) {
    const p1 = coords.get(edge.from);
    const p2 = coords.get(edge.to);
    if (!p1 || !p2) continue;
    const x1 = p1.x + boxW / 2;
    const y1 = p1.y + boxH;
    const x2 = p2.x + boxW / 2;
    const y2 = p2.y;
    const dash = edge.dashed ? ' stroke-dasharray="5 4"' : '';
    const midY = (y1 + y2) / 2;
    parts.push(
      `<path d="M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2 - 3}" fill="none" stroke="#475569" stroke-width="1.5"${dash} marker-end="url(#puml-comp-arrow)"/>`
    );
    if (edge.label) {
      const mx = (x1 + x2) / 2;
      const lw = Math.min(140, edge.label.length * 6.5 + 12);
      parts.push(
        `<rect x="${mx - lw / 2}" y="${midY - 9}" width="${lw}" height="16" rx="3" fill="#ffffff"/>`
      );
      parts.push(
        `<text x="${mx}" y="${midY + 3}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" fill="#334155">${esc(
          edge.label
        )}</text>`
      );
    }
  }

  for (const [id, node] of nodes.entries()) {
    const pos = coords.get(id)!;
    const fill = node.kind === 'database' ? '#eff6ff' : '#f8fafc';
    const stroke = node.kind === 'database' ? '#2563eb' : '#475569';
    parts.push(
      `<rect x="${pos.x}" y="${pos.y}" width="${boxW}" height="${boxH}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`
    );
    parts.push(
      `<text x="${pos.x + boxW / 2}" y="${pos.y + 26}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12.5" font-weight="600" fill="#0f172a">${esc(
        node.label
      )}</text>`
    );
  }

  parts.push('</svg>');
  return parts.join('\n');
}

export function renderPlantUmlToSvg(source: string): PlantUmlRenderResult {
  const trimmed = source.trim();
  if (!trimmed) {
    throw new Error('PlantUML block is empty.');
  }

  const lines = trimmed.split(/\r?\n/);
  let title: string | undefined;
  for (const l of lines) {
    const tm = l.trim().match(/^title\s+(.+)$/i);
    if (tm) {
      title = cleanLabel(tm[1]);
      break;
    }
  }

  const hasClass = lines.some((l) => /^\s*(class|interface|abstract\s+class)\s+\w+/i.test(l) || /<\|--|\*--/.test(l));
  const hasSequence = lines.some((l) =>
    /^\s*(participant|actor)\s+/i.test(l) ||
    /^\s*("[^"]+"|[\w.\-[\]]+)\s*(-->>|->>|-->|->|<--|<-)\s*("[^"]+"|[\w.\-[\]]+)\s*:/.test(l)
  );

  if (hasClass) {
    return {
      diagramType: 'class',
      svg: parseClassDiagram(lines, title),
    };
  }
  if (hasSequence && !lines.some((l) => /\[[^\]]+\]\s*-->\s*\[[^\]]+\]/.test(l))) {
    return {
      diagramType: 'sequence',
      svg: parseSequence(lines, title),
    };
  }
  return {
    diagramType: 'component',
    svg: parseComponentDiagram(lines, title),
  };
}
