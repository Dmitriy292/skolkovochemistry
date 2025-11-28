import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
} from 'reactflow';
import { toPng } from 'html-to-image';
import 'reactflow/dist/style.css';

const STORAGE_STATE = 'chem-map-state';
const STORAGE_SAVED = 'chem-map-saved-list';

const palettes = {
  emerald: { stroke: '#10b981' },
  cyan: { stroke: '#06b6d4' },
  amber: { stroke: '#f59e0b' },
  slate: { stroke: '#475569' },
};

const templates = [
  { id: 'custom', label: 'Своя схема', tone: 'slate', formula: '', summary: 'Пустой холст: добавьте центр и лучи.', rays: [] },
  {
    id: 'alkynes',
    label: 'Алкины',
    tone: 'emerald',
    formula: 'CnH2n-2',
    summary: 'Ациклические непредельные углеводороды с тройной связью.',
    rays: [
      { title: 'Классификация', detail: 'Ациклические, непредельные (ацетиленовые).' },
      { title: 'Строение', detail: 'sp-гибридизация; тройная связь 1σ+2π; угол 180°; r(C≡C)=0,120 нм; E=814 кДж/моль.' },
      { title: 'Номенклатура', detail: 'Суффикс -ин; номер от края ближе к тройной связи; этин, пропин, бутин-1.' },
      { title: 'Изомерия', detail: 'Структурная (скелета), положения тройной связи, межклассовая.' },
      { title: 'Физические св-ва', detail: 'C2–C4 газы, C5–C15 жидкости, C16+ твердые; плохо растворимы в воде.' },
      { title: 'Химические св-ва', detail: 'Присоединение; гидратация Кучерова; полимеризация/циклизация; горение; кислотные свойства.' },
      { title: 'Получение', detail: 'Пиролиз метана; CaC2+2H2O; дегидрогалогенирование дигалогеналканов.' },
      { title: 'Применение', detail: 'Ацетиленовые горелки; синтез ПВХ, каучуков, растворителей.' },
    ],
  },
  {
    id: 'alkanes',
    label: 'Алканы',
    tone: 'amber',
    formula: 'CnH2n+2',
    summary: 'Насыщенные ациклические углеводороды с σ-связями и sp3-гибридизацией.',
    rays: [
      { title: 'Классификация', detail: 'Ациклические, предельные; нормальные и разветвленные.' },
      { title: 'Строение', detail: 'sp3-гибридизация; угол 109,5°; только σ-связи.' },
      { title: 'Номенклатура', detail: 'Суффикс -ан; метан, этан, пропан; номер по ближайшей ветви.' },
      { title: 'Изомерия', detail: 'Скелетная (разветвления).' },
      { title: 'Физические св-ва', detail: 'C1–C4 газы; C5–C16 жидкости; выше — твердые; нерастворимы в воде.' },
      { title: 'Химические св-ва', detail: 'Галогенирование; горение; крекинг; изомеризация.' },
      { title: 'Получение', detail: 'Природный газ и нефть; синтез Фишера–Тропша; гидрогенизация алкенов.' },
      { title: 'Применение', detail: 'Топливо и сырье нефтехимии; растворители.' },
    ],
  },
  {
    id: 'alkenes',
    label: 'Алкены',
    tone: 'cyan',
    formula: 'CnH2n',
    summary: 'Непредельные углеводороды с одной двойной связью и sp2-гибридизацией.',
    rays: [
      { title: 'Классификация', detail: 'Ациклические непредельные; олефины.' },
      { title: 'Строение', detail: 'sp2-гибридизация; угол 120°; π-связь повышает реакционную способность.' },
      { title: 'Номенклатура', detail: 'Суффикс -ен; номер от края ближе к двойной связи; этен, пропен.' },
      { title: 'Изомерия', detail: 'Скелетная; положения двойной связи; цис-/транс-изомерия.' },
      { title: 'Физические св-ва', detail: 'Низшие — газы; средние — жидкости; малорастворимы в воде.' },
      { title: 'Химические св-ва', detail: 'Электрофильное присоединение; полимеризация; мягкое окисление.' },
      { title: 'Получение', detail: 'Дегидратация спиртов; дегидрогалогенирование; крекинг алканов.' },
      { title: 'Применение', detail: 'Сырье для ПЭ, ПВХ, спиртов, гликолей.' },
    ],
  },
];

const CustomNode = ({ data }) => {
  const isCenter = data.isCenter;
  const isEditing = data.isEditing;
  const titleRef = useRef(null);

  useEffect(() => {
    if (isEditing && titleRef.current) titleRef.current.focus();
  }, [isEditing]);

  const stop = (e) => e.stopPropagation();

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        data.onStartEdit?.();
      }}
      className={`group relative rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md ${
        isEditing ? 'ring-2 ring-emerald-300' : ''
      } ${isCenter ? 'w-[240px] px-5 py-4' : 'w-[200px] px-4 py-3'}`}
    >
      <Handle type="target" position={Position.Top} className="opacity-50" />
      <Handle type="target" position={Position.Left} className="opacity-50" />
      <Handle type="target" position={Position.Right} className="opacity-50" />
      <Handle type="target" position={Position.Bottom} className="opacity-50" />
      <Handle type="source" position={Position.Top} className="opacity-50" />
      <Handle type="source" position={Position.Left} className="opacity-50" />
      <Handle type="source" position={Position.Right} className="opacity-50" />
      <Handle type="source" position={Position.Bottom} className="opacity-50" />

      {!isEditing && (
        <>
          <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400">{data.subtitle}</div>
          <div className={`font-semibold text-slate-900 ${isCenter ? 'text-lg' : 'text-sm'}`}>{data.label}</div>
          {data.formula && <div className="mt-1 text-xs font-mono text-slate-600">{data.formula}</div>}
          {data.description && <p className="mt-2 text-xs leading-snug text-slate-600">{data.description}</p>}
          <div className="mt-2 text-[10px] text-slate-400">Двойной клик — редактировать</div>
        </>
      )}

      {isEditing && (
        <div className="space-y-2" onMouseDown={stop}>
          <input
            ref={titleRef}
            value={data.editingTitle}
            onChange={(e) => data.onChangeTitle?.(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-900 outline-none focus:border-emerald-400"
            placeholder="Заголовок"
          />
          <textarea
            value={data.editingDetail}
            onChange={(e) => data.onChangeDetail?.(e.target.value)}
            rows={3}
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900 outline-none focus:border-emerald-400"
            placeholder="Детали"
          />
          <div className="flex justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onFinishEdit?.();
              }}
              className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-400"
            >
              Готово
            </button>
          </div>
        </div>
      )}

      {data.badge && (
        <span className="absolute -left-3 -top-3 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white shadow">
          {data.badge}
        </span>
      )}
    </div>
  );
};

const nodeTypes = { custom: CustomNode };

function buildGraph(template, viewport) {
  const width = viewport?.w || 1200;
  const height = viewport?.h || 700;
  const center = { x: width / 2, y: height / 2 };
  const rays = template.rays || [];
  const radius = Math.min(width, height) * 0.35;

  if (template.id === 'custom') return { nodes: [], edges: [] };

  const nodes = [
    {
      id: 'center',
      type: 'custom',
      position: center,
      data: {
        label: template.label,
        description: template.summary,
        formula: template.formula,
        subtitle: 'Центральная тема',
        tone: template.tone,
        isCenter: true,
      },
    },
  ];

  const edges = [];
  const step = (2 * Math.PI) / Math.max(rays.length, 1);

  rays.forEach((ray, index) => {
    const angle = index * step - Math.PI / 2;
    const x = center.x + radius * Math.cos(angle);
    const y = center.y + radius * Math.sin(angle);
    const nodeId = `ray-${index + 1}`;

    nodes.push({
      id: nodeId,
      type: 'custom',
      position: { x, y },
      data: {
        label: ray.title,
        description: ray.detail,
        subtitle: 'Луч',
        tone: template.tone,
        badge: index + 1,
      },
    });

    edges.push({
      id: `edge-${nodeId}`,
      source: 'center',
      target: nodeId,
      style: { stroke: palettes[template.tone].stroke, strokeWidth: 1.8 },
    });
  });

  return { nodes, edges };
}

function Toolbar({ activeId, onSelectTemplate, onReset, onAddNode, onAddCenter, onNewCustom }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {templates.map((tpl) => (
        <button
          key={tpl.id}
          onClick={() => onSelectTemplate(tpl.id)}
          className={`rounded-full border px-3 py-2 text-sm font-semibold transition ${
            activeId === tpl.id
              ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
          }`}
        >
          {tpl.label}
        </button>
      ))}
      <button
        className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300"
        onClick={onReset}
      >
        Сбросить
      </button>
      <button
        className="rounded-full bg-emerald-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-400"
        onClick={onAddCenter}
      >
        Добавить центр
      </button>
      <button
        className="rounded-full border border-slate-900 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
        onClick={onAddNode}
      >
        Добавить новую карточку
      </button>
      <button
        className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
        onClick={onNewCustom}
      >
        Создать новую свою схему
      </button>
    </div>
  );
}

function SavedList({ saved, onLoad, onRemove }) {
  const hasSaved = saved.length > 0;
  return (
    <div className="h-full min-h-[85vh] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-sm text-slate-700">
      <h3 className="text-lg font-semibold text-slate-900">Мои схемы (автосохранения)</h3>
      <div className="mt-2 space-y-2 max-h-[80vh] overflow-y-auto pr-1">
        {hasSaved ? (
          saved.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2">
              <div>
                <div className="font-semibold text-slate-900">{item.name}</div>
                <div className="text-[11px] text-slate-500">{new Date(item.ts).toLocaleString('ru-RU')}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onLoad(item)}
                  className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Открыть
                </button>
                <button
                  onClick={() => onRemove(item.id)}
                  className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Удалить
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
            Пока нет сохранённых схем. Создайте свою и мы её запишем автоматически.
          </div>
        )}
      </div>
    </div>
  );
}

function Canvas({ nodes, edges, onNodesChange, onEdgesChange, onConnect, onNodeClick, onNodeDoubleClick, onPaneClick, palette, wrapperRef, onExport }) {
  return (
    <div ref={wrapperRef} className="relative h-[85vh] w-full rounded-2xl border border-slate-200 bg-white shadow-sm">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        panOnScroll
        defaultEdgeOptions={{ type: 'smoothstep' }}
        connectionMode="loose"
        className="rounded-2xl"
      >
        <Controls position="top-left" showInteractive={false} />
        <MiniMap pannable zoomable maskColor="#e2e8f0" nodeColor={() => palette.stroke} style={{ height: 100 }} />
        <Background gap={18} color="#cbd5e1" />
      </ReactFlow>
      <button
        onClick={onExport}
        className="absolute bottom-4 right-4 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-400"
      >
        Экспорт PNG
      </button>
    </div>
  );
}

export default function ChemistryApp() {
  const [activeTemplateId, setActiveTemplateId] = useState('custom');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [currentSaveId, setCurrentSaveId] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDetail, setEditingDetail] = useState('');
  const [status, setStatus] = useState('');
  const [viewportSize, setViewportSize] = useState({ w: 1200, h: 700 });
  const [savedSchemes, setSavedSchemes] = useState([]);
  const wrapperRef = useRef(null);

  const activeTemplate = useMemo(() => templates.find((t) => t.id === activeTemplateId) ?? templates[0], [activeTemplateId]);
  const palette = palettes[activeTemplate.tone] ?? palettes.slate;

  useEffect(() => {
    document.documentElement.lang = 'ru';
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_SAVED);
    if (saved) {
      try {
        setSavedSchemes(JSON.parse(saved));
      } catch {
        setSavedSchemes([]);
      }
    }
    const stored = localStorage.getItem(STORAGE_STATE);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.activeTemplateId === 'custom' && parsed.nodes && parsed.edges) {
          setActiveTemplateId('custom');
          setNodes(parsed.nodes);
          setEdges(parsed.edges);
          setCurrentSaveId(parsed.currentSaveId || null);
          return;
        }
        if (parsed.activeTemplateId && parsed.activeTemplateId !== 'custom') {
          setActiveTemplateId(parsed.activeTemplateId);
          const template = templates.find((t) => t.id === parsed.activeTemplateId) ?? templates[0];
          const graph = buildGraph(template, viewportSize);
          setNodes(graph.nodes);
          setEdges(graph.edges);
          return;
        }
      } catch {
        /* ignore */
      }
    }
    const graph = buildGraph(activeTemplate, viewportSize);
    setNodes(graph.nodes);
    setEdges(graph.edges);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    localStorage.setItem(STORAGE_STATE, JSON.stringify({ nodes, edges, activeTemplateId, currentSaveId }));
    if (activeTemplateId === 'custom') {
      const hasContent = nodes.some((n) => {
        const label = (n.data?.label || '').trim();
        const detail = (n.data?.description || '').trim();
        return label || detail;
      });
      if (!hasContent) return;
      const snapshotId = currentSaveId ?? crypto.randomUUID();
      const snapshot = {
        id: snapshotId,
        name: nodes.find((n) => n.data?.isCenter)?.data?.label || 'Своя схема',
        ts: Date.now(),
        nodes,
        edges,
      };
      setSavedSchemes((prev) => {
        const idx = prev.findIndex((s) => s.id === snapshotId);
        let next;
        if (idx >= 0) {
          next = [...prev];
          next[idx] = snapshot;
        } else {
          next = [snapshot, ...prev].slice(0, 7);
        }
        localStorage.setItem(STORAGE_SAVED, JSON.stringify(next));
        return next;
      });
      if (!currentSaveId) setCurrentSaveId(snapshotId);
    }
  }, [nodes, edges, activeTemplateId, currentSaveId]);

  const recomputeSize = useCallback(() => {
    if (!wrapperRef.current) return;
    const { clientWidth, clientHeight } = wrapperRef.current;
    setViewportSize({ w: clientWidth, h: clientHeight });
  }, []);

  useLayoutEffect(() => {
    recomputeSize();
    const onResize = () => recomputeSize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [recomputeSize]);

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            style: { stroke: palette.stroke, strokeWidth: 1.8 },
          },
          eds,
        ),
      ),
    [palette.stroke, setEdges],
  );

  const onNodeClick = (_, node) => {
    setSelectedNodeId(node.id);
  };

  const onNodeDoubleClick = (_, node) => {
    setEditingId(node.id);
    setEditingTitle(node.data.label ?? '');
    setEditingDetail(node.data.description ?? '');
  };

  const onPaneClick = () => {
    setSelectedNodeId('');
    setEditingId('');
  };

  const selectTemplate = (id) => {
    setActiveTemplateId(id);
    setCurrentSaveId(null);
    setSelectedNodeId('');
    setEditingId('');
    setEditingTitle('');
    setEditingDetail('');
    if (id === 'custom') {
      setNodes([]);
      setEdges([]);
      return;
    }
    const template = templates.find((t) => t.id === id) ?? templates[0];
    const graph = buildGraph(template, viewportSize);
    setNodes(graph.nodes);
    setEdges(graph.edges);
  };

  const addCenter = () => {
    const hasCenter = nodes.some((n) => n.data?.isCenter);
    if (hasCenter) {
      setStatus('Центр уже есть');
      return;
    }
    const id = crypto.randomUUID();
    const center = { x: viewportSize.w / 2, y: viewportSize.h / 2 };
    setNodes((prev) => [
      ...prev,
      {
        id,
        type: 'custom',
        position: center,
        data: { label: 'Центральная тема', subtitle: 'Центр', description: '', isCenter: true },
      },
    ]);
    setEditingId(id);
    setEditingTitle('Центральная тема');
    setEditingDetail('');
    setStatus('Центр добавлен');
  };

  const addNode = () => {
    const hasCenter = nodes.some((n) => n.data?.isCenter);
    const baseX = viewportSize.w / 2;
    const baseY = viewportSize.h / 2;
    const offset = Math.min(viewportSize.w, viewportSize.h) * 0.25;
    const position = {
      x: baseX + (Math.random() - 0.5) * offset,
      y: baseY + (Math.random() - 0.5) * offset,
    };
    const id = crypto.randomUUID();
    const label = 'Новая карточка';
    setNodes((prev) => [
      ...prev,
      {
        id,
        type: 'custom',
        position,
        data: {
          label,
          description: '',
          subtitle: hasCenter ? 'Луч' : 'Карточка',
        },
      },
    ]);
    setEditingId(id);
    setEditingTitle(label);
    setEditingDetail('');
    setSelectedNodeId(id);
    setStatus('Карточка добавлена');
  };

  const finishEdit = () => {
    if (!editingId) return;
    setNodes((prev) =>
      prev.map((node) =>
        node.id === editingId
          ? { ...node, data: { ...node.data, label: editingTitle || node.data.label, description: editingDetail } }
          : node,
      ),
    );
    setEditingId('');
    setStatus('Изменения сохранены');
  };

  const removeNode = () => {
    if (!selectedNodeId && !editingId) return;
    const targetId = editingId || selectedNodeId;
    setNodes((prev) => prev.filter((n) => n.id !== targetId));
    setEdges((prev) => prev.filter((e) => e.target !== targetId && e.source !== targetId));
    setSelectedNodeId('');
    setEditingId('');
    setStatus('Карточка удалена');
  };

  const resetTemplate = () => {
    if (activeTemplateId === 'custom') {
      setNodes([]);
      setEdges([]);
      setSelectedNodeId('');
      setEditingId('');
      setEditingTitle('');
      setEditingDetail('');
      setStatus('Пустой холст');
      return;
    }
    const template = templates.find((t) => t.id === activeTemplateId) ?? templates[0];
    const graph = buildGraph(template, viewportSize);
    setNodes(graph.nodes);
    setEdges(graph.edges);
    setSelectedNodeId('');
    setEditingId('');
    setEditingTitle('');
    setEditingDetail('');
    setStatus('Шаблон восстановлен');
  };

  const exportPng = async () => {
    if (!wrapperRef.current) return;
    try {
      const dataUrl = await toPng(wrapperRef.current, { pixelRatio: 2, backgroundColor: '#f8fafc' });
      const link = document.createElement('a');
      link.download = `lsm-${activeTemplate.label}.png`;
      link.href = dataUrl;
      link.click();
      setStatus('PNG сохранен');
    } catch (error) {
      console.error(error);
      setStatus('Не удалось сохранить PNG');
    }
  };

  const loadSaved = (item) => {
    setActiveTemplateId('custom');
    setCurrentSaveId(item.id);
    setNodes(item.nodes || []);
    setEdges(item.edges || []);
    setSelectedNodeId('');
    setEditingId('');
    setEditingTitle('');
    setEditingDetail('');
    setStatus(`Открыта схема: ${item.name}`);
  };

  const removeSaved = (id) => {
    setSavedSchemes((prev) => {
      const next = prev.filter((s) => s.id !== id);
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(next));
      return next;
    });
    if (currentSaveId === id) setCurrentSaveId(null);
  };

  const createNewCustom = () => {
    if (activeTemplateId === 'custom') {
      const hasContent = nodes.some((n) => {
        const label = (n.data?.label || '').trim();
        const detail = (n.data?.description || '').trim();
        return label || detail;
      });
      if (hasContent) {
        const snapshotId = currentSaveId ?? crypto.randomUUID();
        const snapshot = {
          id: snapshotId,
          name: nodes.find((n) => n.data?.isCenter)?.data?.label || 'Своя схема',
          ts: Date.now(),
          nodes,
          edges,
        };
        setSavedSchemes((prev) => {
          const idx = prev.findIndex((s) => s.id === snapshotId);
          let next;
          if (idx >= 0) {
            next = [...prev];
            next[idx] = snapshot;
          } else {
            next = [snapshot, ...prev].slice(0, 7);
          }
          localStorage.setItem(STORAGE_SAVED, JSON.stringify(next));
          return next;
        });
      }
    }
    setActiveTemplateId('custom');
    setCurrentSaveId(null);
    setNodes([]);
    setEdges([]);
    setSelectedNodeId('');
    setEditingId('');
    setEditingTitle('');
    setEditingDetail('');
    setStatus('Новая своя схема');
  };

  const nodesWithEditing = nodes.map((node) =>
    node.id === editingId
      ? {
          ...node,
          draggable: false,
          data: {
            ...node.data,
            isEditing: true,
            editingTitle,
            editingDetail,
            onStartEdit: () => {},
            onChangeTitle: setEditingTitle,
            onChangeDetail: setEditingDetail,
            onFinishEdit: finishEdit,
          },
        }
      : {
          ...node,
          draggable: true,
          data: {
            ...node.data,
            isEditing: false,
            onStartEdit: () => {
              setEditingId(node.id);
              setEditingTitle(node.data.label ?? '');
              setEditingDetail(node.data.description ?? '');
            },
          },
        },
  );

  const selectedLabel = nodes.find((n) => n.id === selectedNodeId)?.data?.label;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="w-full border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-2 px-6 py-4 text-center">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">ChemStructur</p>
          <h1 className="text-2xl font-semibold text-slate-900">Конструктор ЛСМ по химии</h1>
          <p className="text-sm text-slate-600">Двойной клик по карточке — редактировать прямо в ней. Автосохранение включено.</p>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-4 px-6 pb-10 pt-4">
        <Toolbar
          activeId={activeTemplateId}
          onSelectTemplate={selectTemplate}
          onReset={resetTemplate}
          onAddNode={addNode}
          onAddCenter={addCenter}
          onNewCustom={createNewCustom}
        />

        <section className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_280px]">
          <SavedList saved={savedSchemes} onLoad={loadSaved} onRemove={removeSaved} />

          <div className="relative">
            <Canvas
              nodes={nodesWithEditing}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onNodeDoubleClick={onNodeDoubleClick}
              onPaneClick={onPaneClick}
              palette={palette}
              wrapperRef={wrapperRef}
              onExport={exportPng}
            />
            {nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-2xl border border-dashed border-emerald-300 bg-white/80 px-6 py-4 text-center text-sm text-slate-600">
                  Нажмите «Добавить центр», затем «Добавить новую карточку». Карточки можно двигать, соединять и редактировать двойным кликом.
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-sm text-slate-700">
              <h3 className="text-lg font-semibold text-slate-900">Подсказки</h3>
              <ul className="mt-2 space-y-1">
                <li>— Двойной клик по карточке — правка текста прямо в ней.</li>
                <li>— «Добавить центр» → «Добавить новую карточку» для своей схемы.</li>
                <li>— Перетаскивайте узлы и соединяйте их линиями.</li>
                <li>— Автосохранение в браузере; PNG — кнопка внизу холста.</li>
              </ul>
            </div>
            {selectedLabel && (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                Выбрано: <span className="font-semibold text-slate-900">{selectedLabel}</span>
                <button
                  onClick={removeNode}
                  className="ml-3 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:border-rose-300"
                >
                  Удалить выбранную
                </button>
              </div>
            )}
            {status && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{status}</div>}
          </div>
        </section>
      </main>
    </div>
  );
}
