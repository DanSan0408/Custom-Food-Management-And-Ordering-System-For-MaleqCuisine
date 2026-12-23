import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { landingDefaults } from '../config/landingDefaults';
import {
  DEFAULT_BRAND_TOKENS,
  FONT_OPTIONS,
  SECTION_PRESETS,
  buildDefaultHomeCanvas,
  buildDefaultStoryCanvas,
  createSection,
  getContrastRatio,
  makeId,
  sanitizeBrandTokens,
  sanitizeCanvasDoc
} from '../config/canvasDefaults';
import BrandStyleInjector from '../components/canvas/BrandStyleInjector';
import SectionGridStage from '../components/canvas/SectionGridStage';
import CanvasPageRenderer from '../components/canvas/CanvasPageRenderer';
import CanvasInspector from '../components/canvas/CanvasInspector';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
const MAX_HISTORY = 30;

function ContrastBadge({ fg, bg }) {
  const ratio = getContrastRatio(fg, bg);
  if (!ratio) return null;
  const passAAA = ratio >= 7;
  const passAA = ratio >= 4.5;
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded tabular-nums ${
        passAAA
          ? 'bg-emerald-100 text-emerald-800'
          : passAA
            ? 'bg-amber-100 text-amber-800'
            : 'bg-red-100 text-red-700'
      }`}
    >
      {passAAA ? `AAA ${ratio.toFixed(1)}:1` : passAA ? `AA ${ratio.toFixed(1)}:1` : `Low ${ratio.toFixed(1)}:1`}
    </span>
  );
}

export default function DashboardDesigner() {
  const [pageTarget, setPageTarget] = useState('home'); // 'home' | 'story'
  const [viewportMode, setViewportMode] = useState('desktop'); // 'desktop' | 'mobile'
  const [editMode, setEditMode] = useState('simple'); // 'simple' | 'grid'
  const [fullPreview, setFullPreview] = useState(false);
  const [showStylesDrawer, setShowStylesDrawer] = useState(false);
  const [showSectionMenu, setShowSectionMenu] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const [baseLanding, setBaseLanding] = useState(landingDefaults);
  const [menuItems, setMenuItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [slideshowImages, setSlideshowImages] = useState([]);

  // Studio editable state + 30-step Undo/Redo
  const [studioState, setStudioState] = useState({
    brandTokens: DEFAULT_BRAND_TOKENS,
    homeCanvas: buildDefaultHomeCanvas(),
    storyCanvas: buildDefaultStoryCanvas()
  });
  const [past, setPast] = useState([]);
  const [, setFuture] = useState([]);

  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [selectedBlockId, setSelectedBlockId] = useState(null);

  const activeCanvasKey = pageTarget === 'story' ? 'storyCanvas' : 'homeCanvas';
  const activeCanvas = studioState[activeCanvasKey];

  const loadConfig = useCallback(async () => {
    try {
      const [configRes, menuRes, branchesRes] = await Promise.all([
        axios.get(`${API_BASE}/api/dashboard/config`),
        axios.get(`${API_BASE}/api/orders/menu`).catch(() => ({ data: { items: [] } })),
        axios.get(`${API_BASE}/api/orders/branches`).catch(() => ({ data: { branches: [] } }))
      ]);

      const rawLanding = { ...landingDefaults, ...(configRes.data?.landing || {}) };
      setBaseLanding(rawLanding);
      setMenuItems(menuRes.data?.items || []);
      setBranches(branchesRes.data?.branches || []);
      setSlideshowImages(configRes.data?.slideshow || []);

      const hydrated = {
        brandTokens: sanitizeBrandTokens(rawLanding.brandTokens),
        homeCanvas: rawLanding.homeCanvas?.sections?.length
          ? sanitizeCanvasDoc(rawLanding.homeCanvas)
          : buildDefaultHomeCanvas(rawLanding, configRes.data?.story),
        storyCanvas: rawLanding.storyCanvas?.sections?.length
          ? sanitizeCanvasDoc(rawLanding.storyCanvas)
          : buildDefaultStoryCanvas(rawLanding, configRes.data?.fullStory)
      };

      setStudioState(hydrated);
      setPast([]);
      setFuture([]);
      setIsDirty(false);
      setError('');
      setSelectedSectionId(hydrated.homeCanvas.sections[0]?.id || null);
      setSelectedBlockId(hydrated.homeCanvas.sections[0]?.blocks?.[0]?.id || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load storefront configuration');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await loadConfig();
    };
    init();
  }, [loadConfig]);

  const commitChange = useCallback((updater) => {
    setStudioState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      setIsDirty(true);
      setSuccess('');
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setStudioState((curr) => {
        setFuture((f) => [curr, ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      setIsDirty(true);
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setStudioState((curr) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), curr]);
        return next;
      });
      setIsDirty(true);
      return prevFuture.slice(1);
    });
  }, []);

  const handleDeleteBlock = useCallback(
    (sectionId, blockId) => {
      commitChange((prev) => {
        const doc = prev[activeCanvasKey];
        return {
          ...prev,
          [activeCanvasKey]: {
            ...doc,
            sections: doc.sections.map((s) =>
              s.id === sectionId ? { ...s, blocks: s.blocks.filter((b) => b.id !== blockId) } : s
            )
          }
        };
      });
      if (selectedBlockId === blockId) setSelectedBlockId(null);
    },
    [activeCanvasKey, commitChange, selectedBlockId]
  );

  // Keyboard shortcuts: Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z, Delete/Backspace
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (inInput) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !inInput && selectedSectionId && selectedBlockId) {
        e.preventDefault();
        handleDeleteBlock(selectedSectionId, selectedBlockId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteBlock, selectedSectionId, selectedBlockId]);

  const updateActiveSections = useCallback(
    (mapFn) => {
      commitChange((prev) => {
        const doc = prev[activeCanvasKey];
        return {
          ...prev,
          [activeCanvasKey]: {
            ...doc,
            sections: mapFn(doc.sections)
          }
        };
      });
    },
    [activeCanvasKey, commitChange]
  );

  const handleSelectSectionAndPrimary = (secId) => {
    const sec = activeCanvas.sections.find((s) => s.id === secId);
    setSelectedSectionId(secId);
    setSelectedBlockId(sec?.blocks?.[0]?.id || null);
  };

  const handleLayoutChange = useCallback(
    (sectionId, nextLayout) => {
      setStudioState((prev) => {
        const doc = prev[activeCanvasKey];
        let changed = false;
        const nextSections = doc.sections.map((s) => {
          if (s.id !== sectionId) return s;
          const nextBlocks = s.blocks.map((b) => {
            const item = nextLayout.find((l) => l.i === b.id);
            if (!item) return b;
            const w = Math.max(1, Math.min(12, Math.round(item.w)));
            const x = Math.max(0, Math.min(12 - w, Math.round(item.x)));
            const y = Math.max(0, Math.round(item.y));
            const h = Math.max(1, Math.round(item.h));
            if (b.x === x && b.y === y && b.w === w && b.h === h) return b;
            changed = true;
            return { ...b, x, y, w, h };
          });
          return { ...s, blocks: nextBlocks };
        });
        if (!changed) return prev;
        setIsDirty(true);
        return {
          ...prev,
          [activeCanvasKey]: { ...doc, sections: nextSections }
        };
      });
    },
    [activeCanvasKey]
  );

  const handleUpdateSection = (sectionId, patch) => {
    updateActiveSections((secs) => secs.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)));
  };

  const handleUpdateBlock = (sectionId, blockId, patch) => {
    updateActiveSections((secs) =>
      secs.map((s) =>
        s.id === sectionId
          ? { ...s, blocks: s.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)) }
          : s
      )
    );
  };

  const handleUpdateBlockProps = (sectionId, blockId, propsPatch) => {
    updateActiveSections((secs) =>
      secs.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              blocks: s.blocks.map((b) =>
                b.id === blockId ? { ...b, props: { ...(b.props || {}), ...propsPatch } } : b
              )
            }
          : s
      )
    );
  };

  const handleDuplicateBlock = (sectionId, blockId) => {
    updateActiveSections((secs) =>
      secs.map((s) => {
        if (s.id !== sectionId) return s;
        const orig = s.blocks.find((b) => b.id === blockId);
        if (!orig) return s;
        const clone = {
          ...orig,
          id: makeId('blk'),
          y: orig.y + orig.h,
          props: { ...(orig.props || {}) }
        };
        setSelectedBlockId(clone.id);
        return { ...s, blocks: [...s.blocks, clone] };
      })
    );
  };

  const handleAddSection = (preset = null) => {
    const sec = preset
      ? preset.build()
      : createSection({ name: `Section ${activeCanvas.sections.length + 1}` });
    updateActiveSections((secs) => [...secs, sec]);
    setSelectedSectionId(sec.id);
    setSelectedBlockId(sec.blocks?.[0]?.id || null);
    setShowSectionMenu(false);
  };

  const handleMoveSection = (sectionId, dir) => {
    updateActiveSections((secs) => {
      const idx = secs.findIndex((s) => s.id === sectionId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= secs.length) return secs;
      const copy = [...secs];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleDeleteSection = (sectionId) => {
    updateActiveSections((secs) => secs.filter((s) => s.id !== sectionId));
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(null);
      setSelectedBlockId(null);
    }
  };

  const handleLoadJukeboxDefaults = () => {
    if (!window.confirm('Reset to the default Home & Our Story layout? You can still Undo before publishing.')) {
      return;
    }
    const nextHome = sanitizeCanvasDoc(buildDefaultHomeCanvas(baseLanding));
    const nextStory = sanitizeCanvasDoc(buildDefaultStoryCanvas(baseLanding));
    commitChange((prev) => ({
      ...prev,
      brandTokens: sanitizeBrandTokens(DEFAULT_BRAND_TOKENS),
      homeCanvas: nextHome,
      storyCanvas: nextStory
    }));
    const activeNext = pageTarget === 'story' ? nextStory : nextHome;
    setSelectedSectionId(activeNext.sections[0]?.id || null);
    setSelectedBlockId(activeNext.sections[0]?.blocks?.[0]?.id || null);
    setSuccess('Reset to default — click Save & Publish to go live.');
  };

  const handlePublish = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
      const payload = {
        ...baseLanding,
        brandTokens: sanitizeBrandTokens(studioState.brandTokens),
        homeCanvas: sanitizeCanvasDoc(studioState.homeCanvas),
        storyCanvas: sanitizeCanvasDoc(studioState.storyCanvas)
      };
      await axios.put(`${API_BASE}/api/dashboard/landing`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBaseLanding(payload);
      setIsDirty(false);
      setSuccess('Published to live storefront');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish storefront');
    } finally {
      setSaving(false);
    }
  };

  const selectedSection = useMemo(
    () => activeCanvas.sections.find((s) => s.id === selectedSectionId) || null,
    [activeCanvas.sections, selectedSectionId]
  );

  const selectedBlock = useMemo(
    () => selectedSection?.blocks.find((b) => b.id === selectedBlockId) || null,
    [selectedSection, selectedBlockId]
  );

  const selectedSectionIndex = useMemo(
    () => activeCanvas.sections.findIndex((s) => s.id === selectedSectionId),
    [activeCanvas.sections, selectedSectionId]
  );

  const stageWidthClass =
    viewportMode === 'mobile'
      ? 'max-w-[390px] mx-auto shadow-lg border border-stone-300 rounded-xl overflow-hidden'
      : 'w-full';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh] text-sm text-stone-500">
        Loading website editor...
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] w-full flex flex-col bg-stone-100 text-stone-900 overflow-hidden relative">
      {/* Row 1: Calm Top Studio Bar */}
      <header className="shrink-0 bg-white border-b border-stone-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Home / Our Story Switcher */}
          <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200">
            {[
              { id: 'home', label: 'Home Page' },
              { id: 'story', label: 'Our Story Page' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPageTarget(p.id);
                  const nextDoc = p.id === 'story' ? studioState.storyCanvas : studioState.homeCanvas;
                  setSelectedSectionId(nextDoc.sections[0]?.id || null);
                  setSelectedBlockId(nextDoc.sections[0]?.blocks?.[0]?.id || null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                  pageTarget === p.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* + Add Section Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowSectionMenu((v) => !v);
                setShowStylesDrawer(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold border border-stone-300 bg-white text-stone-800 rounded-lg hover:bg-stone-50 transition cursor-pointer"
            >
              + Add Section ▾
            </button>
            {showSectionMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowSectionMenu(false)}
                  aria-hidden="true"
                />
                <div className="absolute left-0 top-full mt-1.5 w-72 p-2 rounded-xl border border-stone-200 bg-white shadow-xl z-40 flex flex-col gap-1 max-h-[65vh] overflow-y-auto">
                  {SECTION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleAddSection(preset)}
                      className="text-left p-2.5 rounded-lg hover:bg-stone-50 border border-transparent hover:border-stone-200 transition cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-stone-900">{preset.label}</div>
                      <div className="text-[11px] text-stone-500">{preset.description}</div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Colors & Fonts Button */}
          <button
            type="button"
            onClick={() => {
              setShowStylesDrawer((v) => !v);
              setShowSectionMenu(false);
            }}
            className={`px-3 py-1.5 text-xs font-semibold border rounded-lg transition cursor-pointer ${
              showStylesDrawer
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
            }`}
          >
            Colors &amp; Fonts
          </button>

          {/* Full Preview Toggle */}
          <button
            type="button"
            onClick={() => setFullPreview((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold border rounded-lg transition cursor-pointer ${
              fullPreview
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
            }`}
          >
            {fullPreview ? 'Exit Preview' : 'Full Preview'}
          </button>

          {/* Desktop / Mobile Switcher */}
          <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200">
            {[
              { id: 'desktop', label: 'Desktop' },
              { id: 'mobile', label: 'Mobile' }
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewportMode(mode.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                  viewportMode === mode.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions & Save & Publish */}
        <div className="flex flex-wrap items-center gap-2">
          {error && <span className="text-xs text-red-600 font-medium">{error}</span>}
          {success && <span className="text-xs text-emerald-700 font-medium">{success}</span>}
          {isDirty && (
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-800 rounded">
              Unsaved
            </span>
          )}
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Undo (Cmd+Z)"
            className="px-3 py-1.5 text-xs font-medium border border-stone-300 bg-white rounded-lg hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={handleLoadJukeboxDefaults}
            disabled={saving}
            className="px-3 py-1.5 text-xs font-medium border border-stone-300 bg-white text-stone-700 rounded-lg hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
          >
            Reset Default
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={saving}
            className="bg-[#D93B18] hover:bg-[#B52F12] text-white font-semibold px-5 py-2 rounded-lg text-xs transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </header>

      {/* Row 2: Section Quick-Jump Bar */}
      <div className="shrink-0 bg-stone-50 border-b border-stone-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold text-stone-500 shrink-0 mr-1">Sections:</span>
        {activeCanvas.sections.map((sec, idx) => {
          const isSelected = selectedSectionId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSelectSectionAndPrimary(sec.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition border cursor-pointer ${
                isSelected
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
              } ${sec.visible === false ? 'opacity-50 line-through' : ''}`}
            >
              {idx + 1}. {sec.name}
            </button>
          );
        })}
      </div>

      {/* Floating Colors & Fonts Drawer */}
      {showStylesDrawer && (
        <div className="absolute left-4 top-[108px] z-40 w-80 max-h-[calc(100vh-12rem)] overflow-y-auto bg-white border border-stone-200 rounded-2xl shadow-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-stone-900">Colors &amp; Fonts</div>
            <button
              type="button"
              onClick={() => setShowStylesDrawer(false)}
              className="text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] text-stone-600">
              <span>Body text on page</span>
              <ContrastBadge fg={studioState.brandTokens.ink} bg={studioState.brandTokens.bg} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-600">
              <span>Button text on accent</span>
              <ContrastBadge fg={studioState.brandTokens.accentText} bg={studioState.brandTokens.accent} />
            </div>
          </div>

          {[
            { key: 'bg', label: 'Page Background' },
            { key: 'surface', label: 'Card Surface' },
            { key: 'ink', label: 'Primary Text' },
            { key: 'muted', label: 'Secondary Text' },
            { key: 'accent', label: 'Accent Color' },
            { key: 'accentText', label: 'Accent Button Text' }
          ].map((c) => (
            <label key={c.key} className="flex flex-col gap-1 text-xs font-medium text-stone-600">
              <span>{c.label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={studioState.brandTokens[c.key] || '#000000'}
                  onChange={(e) =>
                    commitChange((prev) => ({
                      ...prev,
                      brandTokens: { ...prev.brandTokens, [c.key]: e.target.value }
                    }))
                  }
                  className="w-8 h-8 rounded border border-stone-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={studioState.brandTokens[c.key] || ''}
                  onChange={(e) =>
                    commitChange((prev) => ({
                      ...prev,
                      brandTokens: { ...prev.brandTokens, [c.key]: e.target.value }
                    }))
                  }
                  className="flex-1 px-2.5 py-1.5 text-xs border border-stone-300 rounded-md font-mono"
                />
              </div>
            </label>
          ))}

          <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
            <span>Heading Font</span>
            <select
              value={studioState.brandTokens.fontHeading}
              onChange={(e) =>
                commitChange((prev) => ({
                  ...prev,
                  brandTokens: { ...prev.brandTokens, fontHeading: e.target.value }
                }))
              }
              className="px-2.5 py-2 text-xs border border-stone-300 rounded-md bg-white"
            >
              {Object.entries(FONT_OPTIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
            <span>Body Font</span>
            <select
              value={studioState.brandTokens.fontBody}
              onChange={(e) =>
                commitChange((prev) => ({
                  ...prev,
                  brandTokens: { ...prev.brandTokens, fontBody: e.target.value }
                }))
              }
              className="px-2.5 py-2 text-xs border border-stone-300 rounded-md bg-white"
            >
              {Object.entries(FONT_OPTIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Spacious 2-Pane Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Pane: Airy Live Preview */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-stone-200/70 p-4 sm:p-6">
          <div className={stageWidthClass}>
            <BrandStyleInjector brandTokens={studioState.brandTokens} className="min-h-full">
              {viewportMode === 'mobile' || editMode === 'simple' ? (
                <CanvasPageRenderer
                  canvasDoc={activeCanvas}
                  brandTokens={studioState.brandTokens}
                  menuItems={menuItems}
                  branches={branches}
                  slideshowImages={slideshowImages}
                  forceMobile={viewportMode === 'mobile'}
                  showCartTray={false}
                  editable={true}
                  selectedSectionId={selectedSectionId}
                  onSelectSection={handleSelectSectionAndPrimary}
                />
              ) : (
                <div className="flex flex-col">
                  {activeCanvas.sections.map((section) => (
                    <SectionGridStage
                      key={section.id}
                      section={section}
                      brandTokens={studioState.brandTokens}
                      selectedSectionId={selectedSectionId}
                      selectedBlockId={selectedBlockId}
                      onSelectSection={handleSelectSectionAndPrimary}
                      onSelectBlock={(secId, blkId) => {
                        setSelectedSectionId(secId);
                        setSelectedBlockId(blkId);
                      }}
                      onLayoutChange={handleLayoutChange}
                      onDuplicateBlock={handleDuplicateBlock}
                      onDeleteBlock={handleDeleteBlock}
                      onInlineBlockPropsChange={handleUpdateBlockProps}
                      menuItems={menuItems}
                      branches={branches}
                      slideshowImages={slideshowImages}
                      editable={true}
                    />
                  ))}
                  <div className="p-6 flex justify-center border-t border-dashed border-stone-300">
                    <button
                      type="button"
                      onClick={() => handleAddSection()}
                      className="px-4 py-2 text-xs font-semibold border border-stone-300 bg-white text-stone-800 rounded-md hover:border-stone-900 cursor-pointer"
                    >
                      + Add New Section
                    </button>
                  </div>
                </div>
              )}
            </BrandStyleInjector>
          </div>
        </main>

        {/* Right Pane: Spacious Editor Inspector */}
        {!fullPreview && (
          <div className="w-[380px] xl:w-[420px] shrink-0 bg-white border-l border-stone-200 flex flex-col overflow-hidden">
            {selectedSection && (
              <div className="px-5 py-3 bg-stone-50 border-b border-stone-200 flex flex-col gap-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-stone-900 truncate">
                    {selectedSectionIndex >= 0 ? `${selectedSectionIndex + 1}. ` : ''}
                    {selectedSection.name}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={selectedSectionIndex <= 0}
                      onClick={() => handleMoveSection(selectedSection.id, -1)}
                      className="px-2 py-1 text-[11px] font-medium bg-white border border-stone-300 rounded hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      disabled={selectedSectionIndex < 0 || selectedSectionIndex >= activeCanvas.sections.length - 1}
                      onClick={() => handleMoveSection(selectedSection.id, 1)}
                      className="px-2 py-1 text-[11px] font-medium bg-white border border-stone-300 rounded hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSection(selectedSection.id, { visible: selectedSection.visible === false })
                      }
                      className="px-2 py-1 text-[11px] font-medium bg-white border border-stone-300 rounded hover:bg-stone-100 cursor-pointer"
                    >
                      {selectedSection.visible === false ? 'Show' : 'Hide'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(selectedSection.id)}
                      className="px-2 py-1 text-[11px] font-medium bg-white border border-red-200 text-red-600 rounded hover:bg-red-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <details className="text-[11px] text-stone-600">
                  <summary className="cursor-pointer font-medium hover:text-stone-900 select-none">
                    Advanced
                  </summary>
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <span>Editing Mode</span>
                    <div className="flex items-center bg-white p-0.5 rounded-md border border-stone-200">
                      {[
                        { id: 'simple', label: 'Simple Edit' },
                        { id: 'grid', label: 'Grid Drag' }
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEditMode(m.id)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                            editMode === m.id ? 'bg-stone-900 text-white' : 'text-stone-600'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </details>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-hidden">
              <CanvasInspector
                selectedSection={selectedSection}
                selectedBlock={selectedBlock}
                menuItems={menuItems}
                onUpdateSection={handleUpdateSection}
                onUpdateBlock={handleUpdateBlock}
                onUpdateBlockProps={handleUpdateBlockProps}
                onDuplicateBlock={handleDuplicateBlock}
                onDeleteBlock={handleDeleteBlock}
                onDeleteSection={handleDeleteSection}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
