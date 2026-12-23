import { useMemo } from 'react';
import { GridLayout, useContainerWidth, noCompactor, verticalCompactor } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import { isLightColor, resolveMediaUrl } from '../../config/canvasDefaults';
import CanvasBlockRenderer from './CanvasBlockRenderer';

function computeSectionDark(section, brandBg) {
  if (section.textTone === 'light') return true;
  if (section.textTone === 'dark') return false;
  if (section.bgType === 'image' || section.bgType === 'gradient') return true;
  const bg = section.bgColor || brandBg || '#F7F6F4';
  return !isLightColor(bg);
}

export default function SectionGridStage({
  section,
  brandTokens,
  selectedSectionId,
  selectedBlockId,
  onSelectSection,
  onSelectBlock,
  onLayoutChange,
  onDuplicateBlock,
  onDeleteBlock,
  onInlineBlockPropsChange,
  menuItems = [],
  branches = [],
  slideshowImages = [],
  editable = true
}) {
  const { width, containerRef } = useContainerWidth();
  const isSectionSelected = selectedSectionId === section.id && !selectedBlockId;
  const isDark = computeSectionDark(section, brandTokens?.bg);

  const layout = useMemo(
    () =>
      (section.blocks || []).map((b) => ({
        i: b.id,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        minW: 2,
        maxW: 12,
        minH: 1
      })),
    [section.blocks]
  );

  const sectionBgStyle = useMemo(() => {
    const style = {
      paddingTop: `${section.paddingY || 56}px`,
      paddingBottom: `${section.paddingY || 56}px`,
      minHeight: section.minHeight ? `${section.minHeight}px` : '180px'
    };
    if (section.bgType === 'gradient' && section.bgGradient) {
      style.backgroundImage = section.bgGradient;
    } else if (section.bgType === 'image' && section.bgImage) {
      style.backgroundImage = `url(${resolveMediaUrl(section.bgImage)})`;
      style.backgroundSize = 'cover';
      style.backgroundPosition = 'center';
    } else if (section.bgColor) {
      style.backgroundColor = section.bgColor;
    }
    return style;
  }, [section]);

  const handleLayoutChange = (nextLayout) => {
    if (!editable || !onLayoutChange) return;
    onLayoutChange(section.id, nextLayout);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onSelectSection?.(section.id);
        }
      }}
      className={`relative w-full transition-shadow ${
        isSectionSelected ? 'ring-2 ring-inset ring-stone-900' : 'hover:ring-1 hover:ring-inset hover:ring-stone-400/60'
      } ${section.visible === false ? 'opacity-45' : ''}`}
      style={sectionBgStyle}
    >
      {section.bgType === 'image' && section.bgImage && (section.overlayOpacity || 0) > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: `rgba(0,0,0,${section.overlayOpacity})` }}
        />
      )}

      {/* Section label badge */}
      <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectSection?.(section.id);
          }}
          className={`px-2 py-0.5 text-[11px] font-medium rounded border transition cursor-pointer ${
            isSectionSelected
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white/90 text-stone-700 border-stone-300 hover:bg-white'
          }`}
        >
          {section.name || 'Section'}
          {section.visible === false ? ' (Hidden)' : ''}
        </button>
      </div>

      <div
        className="relative mx-auto px-4 sm:px-6"
        style={{ maxWidth: section.fullBleed ? '100%' : 'var(--canvas-max-w, 1200px)' }}
      >
        {/* 12-column subtle alignment guide overlay */}
        {editable && (
          <div
            className="pointer-events-none absolute inset-y-0 inset-x-4 sm:inset-x-6 grid grid-cols-12 gap-4 opacity-25"
            aria-hidden="true"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-full border-x border-dashed border-stone-400/50" />
            ))}
          </div>
        )}

        <div ref={containerRef} className="w-full relative min-h-[120px]">
          {(section.blocks || []).length === 0 ? (
            <div
              onClick={() => onSelectSection?.(section.id)}
              className="w-full py-14 border border-dashed border-stone-400/70 rounded-lg flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer bg-white/40"
            >
              <span className="text-sm font-medium text-stone-700">Empty section</span>
              <span className="text-xs text-stone-500">
                Click any element in the left Add panel to place it here.
              </span>
            </div>
          ) : (
            width > 0 && (
              <GridLayout
                width={width}
                layout={layout}
                compactor={section.compactMode === 'vertical' ? verticalCompactor : noCompactor}
                gridConfig={{
                  cols: 12,
                  rowHeight: section.rowHeight || 44,
                  margin: [16, 16],
                  containerPadding: [0, 0]
                }}
                dragConfig={{ enabled: editable, handle: '.canvas-drag-handle' }}
                resizeConfig={{ enabled: editable, handles: ['se', 'e', 's'] }}
                onLayoutChange={handleLayoutChange}
              >
                {(section.blocks || []).map((block) => {
                  const isSelected = selectedBlockId === block.id;
                  return (
                    <div
                      key={block.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectBlock?.(section.id, block.id);
                      }}
                      className={`group relative rounded transition-shadow ${
                        isSelected
                          ? 'ring-2 ring-stone-900 z-20'
                          : 'hover:ring-1 hover:ring-stone-500/70 z-10'
                      }`}
                    >
                      {editable && (
                        <div
                          className={`absolute -top-3 left-2 right-2 z-30 flex items-center justify-between pointer-events-none transition-opacity ${
                            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <div className="canvas-drag-handle pointer-events-auto cursor-grab active:cursor-grabbing flex items-center gap-1 px-2 py-0.5 rounded bg-stone-900 text-white text-[11px] font-medium shadow-sm">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                              <circle cx="9" cy="6" r="1" />
                              <circle cx="15" cy="6" r="1" />
                              <circle cx="9" cy="12" r="1" />
                              <circle cx="15" cy="12" r="1" />
                              <circle cx="9" cy="18" r="1" />
                              <circle cx="15" cy="18" r="1" />
                            </svg>
                            <span className="tabular-nums">
                              {block.w}×{block.h}
                            </span>
                          </div>

                          <div className="pointer-events-auto flex items-center gap-1">
                            <button
                              type="button"
                              title="Duplicate block"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateBlock?.(section.id, block.id);
                              }}
                              className="p-1 rounded bg-white text-stone-700 border border-stone-300 hover:bg-stone-100 shadow-sm cursor-pointer"
                            >
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                                <rect x="9" y="9" width="11" height="11" rx="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              title="Delete block"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteBlock?.(section.id, block.id);
                              }}
                              className="p-1 rounded bg-white text-red-600 border border-stone-300 hover:bg-red-50 shadow-sm cursor-pointer"
                            >
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="h-full w-full overflow-hidden">
                        <CanvasBlockRenderer
                          block={block}
                          editable={editable}
                          isDarkSection={isDark}
                          menuItems={menuItems}
                          branches={branches}
                          slideshowImages={slideshowImages}
                          onInlineChange={(patch) => onInlineBlockPropsChange?.(section.id, block.id, patch)}
                        />
                      </div>
                    </div>
                  );
                })}
              </GridLayout>
            )
          )}
        </div>
      </div>
    </div>
  );
}
