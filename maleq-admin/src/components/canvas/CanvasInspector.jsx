import { useState } from 'react';
import axios from 'axios';
import { autoFitImageFile } from '../../utils/imageAutoFit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium text-stone-700">
      <span>{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900';

export default function CanvasInspector({
  selectedSection,
  selectedBlock,
  menuItems = [],
  onUpdateSection,
  onUpdateBlock,
  onUpdateBlockProps,
  onDuplicateBlock,
  onDeleteBlock,
  onDeleteSection
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSummary, setUploadSummary] = useState('');
  const [imageFitMode, setImageFitMode] = useState('whole');

  const uploadImage = async (file, onSuccessUrl, presetKey = 'hero') => {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    setUploadSummary('');
    try {
      const fitted = await autoFitImageFile(file, presetKey, { mode: imageFitMode });
      const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
      const formData = new FormData();
      formData.append('image', fitted.file);
      const res = await axios.post(`${API_BASE}/api/dashboard/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data?.url) {
        onSuccessUrl(res.data.url);
        if (fitted.summary) setUploadSummary(fitted.summary);
      }
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (!selectedSection && !selectedBlock) {
    return (
      <aside className="w-full h-full bg-white p-6 flex flex-col justify-center text-center gap-2">
        <p className="text-sm font-semibold text-stone-800">Select a section to edit</p>
        <p className="text-xs text-stone-500 leading-relaxed">
          Click any section on the preview or in the top bar to change its text and photos.
        </p>
      </aside>
    );
  }

  // Block Inspector
  if (selectedBlock && selectedSection) {
    const p = selectedBlock.props || {};
    const setProp = (patch) => onUpdateBlockProps(selectedSection.id, selectedBlock.id, patch);

    const setGeometry = (key, rawVal) => {
      const val = Math.round(Number(rawVal) || 0);
      let { x, y, w, h } = selectedBlock;
      if (key === 'w') {
        w = Math.max(1, Math.min(12, val));
        if (x + w > 12) x = 12 - w;
      } else if (key === 'x') {
        x = Math.max(0, Math.min(12 - w, val));
      } else if (key === 'y') {
        y = Math.max(0, val);
      } else if (key === 'h') {
        h = Math.max(1, Math.min(40, val));
      }
      onUpdateBlock(selectedSection.id, selectedBlock.id, { x, y, w, h });
    };

    return (
      <aside className="w-full bg-white flex flex-col h-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-stone-900 capitalize">
              {selectedBlock.type.replace(/_/g, ' ')}
            </div>
            <div className="text-[11px] text-stone-500">{selectedSection.name}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDuplicateBlock(selectedSection.id, selectedBlock.id)}
              className="px-2.5 py-1 text-[11px] font-medium border border-stone-300 rounded-md hover:bg-stone-50 cursor-pointer"
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => onDeleteBlock(selectedSection.id, selectedBlock.id)}
              className="px-2.5 py-1 text-[11px] font-medium border border-red-200 text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {uploadError && (
            <div className="p-2.5 text-xs bg-red-50 text-red-700 border border-red-200 rounded-lg">
              {uploadError}
            </div>
          )}
          {uploadSummary && (
            <div className="p-2.5 text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg">
              {uploadSummary}
            </div>
          )}

          {/* Auto-Fit Mode Toggle */}
          <div className="flex items-center justify-between gap-2 text-xs text-stone-600">
            <span>Photo Upload Mode</span>
            <div className="flex items-center bg-stone-100 p-0.5 rounded-md border border-stone-200">
              <button
                type="button"
                onClick={() => setImageFitMode('whole')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  imageFitMode === 'whole' ? 'bg-stone-900 text-white' : 'text-stone-600'
                }`}
              >
                Whole
              </button>
              <button
                type="button"
                onClick={() => setImageFitMode('cover')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  imageFitMode === 'cover' ? 'bg-stone-900 text-white' : 'text-stone-600'
                }`}
              >
                Fill Crop
              </button>
            </div>
          </div>

          {/* Type-specific fields */}
          {selectedBlock.type === 'heading_text' && (
            <>
              <Field label="Heading">
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => setProp({ title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Body Copy">
                <textarea
                  rows={4}
                  value={p.body || ''}
                  onChange={(e) => setProp({ body: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Tag">
                  <select value={p.tag || 'h2'} onChange={(e) => setProp({ tag: e.target.value })} className={inputCls}>
                    <option value="h1">H1</option>
                    <option value="h2">H2</option>
                    <option value="h3">H3</option>
                    <option value="p">Paragraph</option>
                  </select>
                </Field>
                <Field label="Size">
                  <select value={p.size || 'lg'} onChange={(e) => setProp({ size: e.target.value })} className={inputCls}>
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">Display</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Alignment">
                  <select value={p.align || 'left'} onChange={(e) => setProp({ align: e.target.value })} className={inputCls}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </Field>
                <Field label="Font">
                  <select value={p.font || 'heading'} onChange={(e) => setProp({ font: e.target.value })} className={inputCls}>
                    <option value="heading">Heading</option>
                    <option value="body">Body</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(p.surfaceFill)}
                  onChange={(e) => setProp({ surfaceFill: e.target.checked })}
                />
                Show card background fill
              </label>
            </>
          )}

          {selectedBlock.type === 'image' && (
            <>
              <Field label="Upload Photo">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => uploadImage(e.target.files?.[0], (url) => setProp({ src: url }))}
                  className="text-xs text-stone-600"
                />
              </Field>
              <Field label="Image URL">
                <input
                  type="text"
                  value={p.src || ''}
                  onChange={(e) => setProp({ src: e.target.value })}
                  placeholder="/uploads/... or https://..."
                  className={inputCls}
                />
              </Field>
              <Field label="Alt Text">
                <input
                  type="text"
                  value={p.alt || ''}
                  onChange={(e) => setProp({ alt: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Caption">
                <input
                  type="text"
                  value={p.caption || ''}
                  onChange={(e) => setProp({ caption: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Fit">
                  <select value={p.fit || 'cover'} onChange={(e) => setProp({ fit: e.target.value })} className={inputCls}>
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </Field>
                <Field label="Focal Point">
                  <select value={p.focal || 'center'} onChange={(e) => setProp({ focal: e.target.value })} className={inputCls}>
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.rounded !== false}
                  onChange={(e) => setProp({ rounded: e.target.checked })}
                />
                Rounded corners
              </label>
            </>
          )}

          {selectedBlock.type === 'slideshow' && (
            <>
              <Field label="Hero Headline">
                <input
                  type="text"
                  value={p.headline || p.title || ''}
                  onChange={(e) => setProp({ headline: e.target.value, title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Headline Accent (Gold)">
                <input
                  type="text"
                  value={p.headlineAccent || ''}
                  onChange={(e) => setProp({ headlineAccent: e.target.value })}
                  placeholder="Hot plates."
                  className={inputCls}
                />
              </Field>
              <Field label="Subtitle">
                <textarea
                  rows={2}
                  value={p.subtitle || ''}
                  onChange={(e) => setProp({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Primary Button">
                  <input
                    type="text"
                    value={p.primaryCta || ''}
                    onChange={(e) => setProp({ primaryCta: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Secondary Button">
                  <input
                    type="text"
                    value={p.secondaryCta || ''}
                    onChange={(e) => setProp({ secondaryCta: e.target.value })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="Slide Interval (ms)">
                <input
                  type="number"
                  min={2500}
                  step={500}
                  value={p.intervalMs || 4500}
                  onChange={(e) => setProp({ intervalMs: Number(e.target.value) || 4500 })}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.autoplay !== false}
                  onChange={(e) => setProp({ autoplay: e.target.checked })}
                />
                Autoplay slides
              </label>
              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold text-stone-700">Hero Slides</div>
                {(Array.isArray(p.slides) ? p.slides : []).map((slide, idx) => (
                  <div key={idx} className="p-2 rounded border border-stone-200 bg-stone-50 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-stone-700">Slide {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (p.slides || []).filter((_, i) => i !== idx);
                          setProp({ slides: next });
                        }}
                        className="text-[10px] text-red-600 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={slide.alt || slide.caption || ''}
                      onChange={(e) => {
                        const next = [...(p.slides || [])];
                        next[idx] = { ...slide, alt: e.target.value, caption: e.target.value };
                        setProp({ slides: next });
                      }}
                      placeholder="Slide description / alt"
                      className={inputCls}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(e) =>
                        uploadImage(
                          e.target.files?.[0],
                          (url) => {
                            const next = [...(p.slides || [])];
                            next[idx] = { ...slide, image: url, url };
                            setProp({ useGlobalSlides: false, slides: next });
                          },
                          'hero'
                        )
                      }
                      className="text-[11px] text-stone-600"
                    />
                  </div>
                ))}
                <Field label="Add New Slide Photo">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) =>
                      uploadImage(
                        e.target.files?.[0],
                        (url) => {
                          const next = [...(p.slides || []), { image: url, alt: 'Hero slide' }];
                          setProp({ useGlobalSlides: false, slides: next });
                        },
                        'hero'
                      )
                    }
                    className="text-xs text-stone-600"
                  />
                </Field>
              </div>
            </>
          )}

          {selectedBlock.type === 'button' && (
            <>
              <Field label="Label">
                <input
                  type="text"
                  value={p.label || ''}
                  onChange={(e) => setProp({ label: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Style">
                  <select value={p.variant || 'solid'} onChange={(e) => setProp({ variant: e.target.value })} className={inputCls}>
                    <option value="solid">Solid</option>
                    <option value="outline">Outline</option>
                    <option value="ghost">Ghost</option>
                  </select>
                </Field>
                <Field label="Alignment">
                  <select value={p.align || 'left'} onChange={(e) => setProp({ align: e.target.value })} className={inputCls}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </Field>
              </div>
              <Field label="Action">
                <select value={p.action || 'menu'} onChange={(e) => setProp({ action: e.target.value })} className={inputCls}>
                  <option value="menu">Go to Menu (/customer/order)</option>
                  <option value="reserve">Scroll to Reservation</option>
                  <option value="story">Go to Story (/customer/story)</option>
                  <option value="track">Track Order (/track-order)</option>
                  <option value="add_dish">Add Linked Dish to Cart</option>
                  <option value="custom_url">Custom URL</option>
                </select>
              </Field>
              {p.action === 'add_dish' && (
                <Field label="Linked Dish">
                  <select value={p.dishId || ''} onChange={(e) => setProp({ dishId: e.target.value })} className={inputCls}>
                    <option value="">Select a dish...</option>
                    {menuItems.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (RM {Number(m.price || 0).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {p.action === 'custom_url' && (
                <Field label="URL">
                  <input
                    type="text"
                    value={p.customUrl || ''}
                    onChange={(e) => setProp({ customUrl: e.target.value })}
                    placeholder="https://... or /customer/order"
                    className={inputCls}
                  />
                </Field>
              )}
            </>
          )}

          {selectedBlock.type === 'quote' && (
            <>
              <Field label="Quote Text">
                <textarea
                  rows={4}
                  value={p.quote || ''}
                  onChange={(e) => setProp({ quote: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Author">
                <input type="text" value={p.author || ''} onChange={(e) => setProp({ author: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Role / Context">
                <input type="text" value={p.role || ''} onChange={(e) => setProp({ role: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'stat_card' && (
            <>
              <Field label="Metric Value">
                <input type="text" value={p.value || ''} onChange={(e) => setProp({ value: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Description">
                <textarea rows={3} value={p.description || ''} onChange={(e) => setProp({ description: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'divider' && (
            <Field label="Style">
              <select value={p.style || 'line'} onChange={(e) => setProp({ style: e.target.value })} className={inputCls}>
                <option value="line">Hairline Rule</option>
                <option value="space">Blank Spacer</option>
              </select>
            </Field>
          )}

          {selectedBlock.type === 'dish_spotlight' && (
            <>
              <Field label="Live Menu Dish">
                <select value={p.dishId || ''} onChange={(e) => setProp({ dishId: e.target.value })} className={inputCls}>
                  <option value="">Use Custom Fallback</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — RM {Number(m.price || 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Button Label">
                <input
                  type="text"
                  value={p.buttonLabel || 'Add to Order'}
                  onChange={(e) => setProp({ buttonLabel: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(p.floating)}
                  onChange={(e) => setProp({ floating: e.target.checked })}
                />
                Gentle floating animation
              </label>
            </>
          )}

          {selectedBlock.type === 'live_menu' && (
            <>
              <Field label="Section Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Subtitle">
                <input type="text" value={p.subtitle || ''} onChange={(e) => setProp({ subtitle: e.target.value })} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="All Tab Label">
                  <input type="text" value={p.allLabel || 'All'} onChange={(e) => setProp({ allLabel: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Add Button Label">
                  <input type="text" value={p.actionLabel || '+ Add'} onChange={(e) => setProp({ actionLabel: e.target.value })} className={inputCls} />
                </Field>
              </div>
              <Field label="Drawer Button Label">
                <input type="text" value={p.drawerCta || 'Customize & Order'} onChange={(e) => setProp({ drawerCta: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Max Dishes">
                <input
                  type="number"
                  min={2}
                  max={48}
                  value={p.maxItems || 24}
                  onChange={(e) => setProp({ maxItems: Number(e.target.value) || 24 })}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
            </>
          )}

          {selectedBlock.type === 'kitchen_strip' && (
            <>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Subtitle">
                <input type="text" value={p.subtitle || ''} onChange={(e) => setProp({ subtitle: e.target.value })} className={inputCls} />
              </Field>
              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold text-stone-700">Kitchen Photos</div>
                {(Array.isArray(p.items) ? p.items : []).map((item, idx) => (
                  <div key={idx} className="p-2 rounded border border-stone-200 bg-stone-50 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-stone-700">Photo {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setProp({ items: (p.items || []).filter((_, i) => i !== idx) })}
                        className="text-[10px] text-red-600 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={item.caption || ''}
                      onChange={(e) => {
                        const next = [...(p.items || [])];
                        next[idx] = { ...item, caption: e.target.value };
                        setProp({ items: next });
                      }}
                      placeholder="Short caption"
                      className={inputCls}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(e) =>
                        uploadImage(
                          e.target.files?.[0],
                          (url) => {
                            const next = [...(p.items || [])];
                            next[idx] = { ...item, image: url };
                            setProp({ items: next });
                          },
                          'kitchen_card'
                        )
                      }
                      className="text-[11px] text-stone-600"
                    />
                  </div>
                ))}
                <Field label="Add New Kitchen Photo">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) =>
                      uploadImage(
                        e.target.files?.[0],
                        (url) => setProp({ items: [...(p.items || []), { image: url, caption: 'Fresh dish' }] }),
                        'kitchen_card'
                      )
                    }
                    className="text-xs text-stone-600"
                  />
                </Field>
              </div>
            </>
          )}

          {selectedBlock.type === 'ambience_strip' && (
            <>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Subtitle">
                <textarea rows={2} value={p.subtitle || ''} onChange={(e) => setProp({ subtitle: e.target.value })} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Primary Button">
                  <input type="text" value={p.primaryCta || ''} onChange={(e) => setProp({ primaryCta: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Secondary Button">
                  <input type="text" value={p.secondaryCta || ''} onChange={(e) => setProp({ secondaryCta: e.target.value })} className={inputCls} />
                </Field>
              </div>
              {[0, 1, 2].map((idx) => (
                <Field key={idx} label={`Collage Photo ${idx + 1}`}>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) =>
                      uploadImage(
                        e.target.files?.[0],
                        (url) => {
                          const next = [...(p.images || ['', '', ''])];
                          next[idx] = url;
                          setProp({ images: next });
                        },
                        'ambience'
                      )
                    }
                    className="text-xs text-stone-600"
                  />
                </Field>
              ))}
            </>
          )}

          {selectedBlock.type === 'story_note' && (
            <>
              <Field label="Quote">
                <textarea rows={4} value={p.quote || ''} onChange={(e) => setProp({ quote: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Attribution">
                <input type="text" value={p.attribution || ''} onChange={(e) => setProp({ attribution: e.target.value })} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Primary Button">
                  <input type="text" value={p.primaryCta || ''} onChange={(e) => setProp({ primaryCta: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Secondary Button">
                  <input type="text" value={p.secondaryCta || ''} onChange={(e) => setProp({ secondaryCta: e.target.value })} className={inputCls} />
                </Field>
              </div>
            </>
          )}

          {selectedBlock.type === 'store_footer' && (
            <>
              <Field label="Theme Tone">
                <select value={p.tone || 'dark'} onChange={(e) => setProp({ tone: e.target.value })} className={inputCls}>
                  <option value="dark">Charcoal Dark (Home)</option>
                  <option value="walnut">Warm Walnut (Story)</option>
                </select>
              </Field>
              <Field label="Brand Name">
                <input type="text" value={p.brandName || ''} onChange={(e) => setProp({ brandName: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Tagline">
                <input type="text" value={p.tagline || ''} onChange={(e) => setProp({ tagline: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Address">
                <input type="text" value={p.address || ''} onChange={(e) => setProp({ address: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Opening Hours">
                <input type="text" value={p.hours || ''} onChange={(e) => setProp({ hours: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Phone">
                <input type="text" value={p.phone || ''} onChange={(e) => setProp({ phone: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Copyright">
                <input type="text" value={p.copyright || ''} onChange={(e) => setProp({ copyright: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'order_methods' && (
            <>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Delivery Note">
                <input type="text" value={p.deliveryNote || ''} onChange={(e) => setProp({ deliveryNote: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Pickup Note">
                <input type="text" value={p.pickupNote || ''} onChange={(e) => setProp({ pickupNote: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Dine-In Note">
                <input type="text" value={p.dineInNote || ''} onChange={(e) => setProp({ dineInNote: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'reservation_form' && (
            <>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Subtitle">
                <textarea rows={2} value={p.subtitle || ''} onChange={(e) => setProp({ subtitle: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'hours_location' && (
            <>
              <Field label="Heading">
                <input type="text" value={p.heading || ''} onChange={(e) => setProp({ heading: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Footer Note">
                <textarea rows={2} value={p.note || ''} onChange={(e) => setProp({ note: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}

          {selectedBlock.type === 'announcement' && (
            <>
              <Field label="Message">
                <input type="text" value={p.message || ''} onChange={(e) => setProp({ message: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Link Label">
                <input type="text" value={p.linkLabel || ''} onChange={(e) => setProp({ linkLabel: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Link Destination">
                <select value={p.linkAction || 'menu'} onChange={(e) => setProp({ linkAction: e.target.value })} className={inputCls}>
                  <option value="menu">Order Menu</option>
                  <option value="story">Our Story</option>
                  <option value="track">Track Order</option>
                </select>
              </Field>
            </>
          )}

          {selectedBlock.type === 'marquee' && (
            <>
              <Field label="Pill Tone">
                <select value={p.tone || 'accent'} onChange={(e) => setProp({ tone: e.target.value })} className={inputCls}>
                  <option value="accent">Brand Accent</option>
                  <option value="dark">Deep Espresso</option>
                  <option value="soft">Crisp White Card</option>
                </select>
              </Field>
              <Field label="Ticker Items (one per line)">
                <textarea
                  rows={5}
                  value={(Array.isArray(p.items) ? p.items : []).join('\n')}
                  onChange={(e) =>
                    setProp({
                      items: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    })
                  }
                  className={inputCls}
                />
              </Field>
            </>
          )}

          {selectedBlock.type === 'bento_showcase' && (
            <>
              <Field label="Order Card Heading">
                <input
                  type="text"
                  value={p.orderHeading || ''}
                  onChange={(e) => setProp({ orderHeading: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Order Card Note">
                <textarea
                  rows={2}
                  value={p.orderNote || ''}
                  onChange={(e) => setProp({ orderNote: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Story Card Title">
                <input
                  type="text"
                  value={p.storyTitle || ''}
                  onChange={(e) => setProp({ storyTitle: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Story Card Copy">
                <textarea
                  rows={2}
                  value={p.storyBody || ''}
                  onChange={(e) => setProp({ storyBody: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Upload Story Photo">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => uploadImage(e.target.files?.[0], (url) => setProp({ storyImage: url }))}
                  className="text-xs text-stone-600"
                />
              </Field>
              <Field label="Featured Quick-Add Dish">
                <select value={p.dishId || ''} onChange={(e) => setProp({ dishId: e.target.value })} className={inputCls}>
                  <option value="">Use Default Fallback Dish</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — RM {Number(m.price || 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}

          {selectedBlock.type === 'story_hero' && (
            <>
              <Field label="Headline">
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => setProp({ title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Subtitle">
                <textarea
                  rows={2}
                  value={p.subtitle || ''}
                  onChange={(e) => setProp({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Pull Quote">
                <textarea
                  rows={3}
                  value={p.quote || ''}
                  onChange={(e) => setProp({ quote: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Quote Author">
                <input
                  type="text"
                  value={p.quoteAuthor || ''}
                  onChange={(e) => setProp({ quoteAuthor: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Upload Hero Photo">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => uploadImage(e.target.files?.[0], (url) => setProp({ image: url }), 'story_hero')}
                  className="text-xs text-stone-600"
                />
              </Field>
            </>
          )}

          {selectedBlock.type === 'story_chapter' && (
            <>
              <Field label="Chapter Title">
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => setProp({ title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Narrative">
                <textarea
                  rows={4}
                  value={p.body || ''}
                  onChange={(e) => setProp({ body: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Photo Side">
                <select
                  value={p.imageSide || 'left'}
                  onChange={(e) => setProp({ imageSide: e.target.value })}
                  className={inputCls}
                >
                  <option value="left">Photo on Left</option>
                  <option value="right">Photo on Right</option>
                </select>
              </Field>
              <Field label="Upload Chapter Photo">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => uploadImage(e.target.files?.[0], (url) => setProp({ image: url }), 'story_chapter')}
                  className="text-xs text-stone-600"
                />
              </Field>
              <Field label="Paired Dish">
                <select
                  value={p.pairedDishId || p.dishId || ''}
                  onChange={(e) => setProp({ pairedDishId: e.target.value, dishId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Use Default Fallback Dish</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — RM {Number(m.price || 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="CTA Button Label">
                <input
                  type="text"
                  value={p.ctaLabel || 'Taste this dish'}
                  onChange={(e) => setProp({ ctaLabel: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </>
          )}

          {selectedBlock.type === 'kitchen_timeline' && (
            <>
              <Field label="Section Heading">
                <input
                  type="text"
                  value={p.heading || ''}
                  onChange={(e) => setProp({ heading: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA Button Label">
                <input
                  type="text"
                  value={p.ctaLabel || ''}
                  onChange={(e) => setProp({ ctaLabel: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold text-stone-700">Timeline Slots</div>
                {(Array.isArray(p.slots) ? p.slots : []).map((slot, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 flex flex-col gap-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={slot.time || ''}
                        onChange={(e) => {
                          const next = [...(p.slots || [])];
                          next[idx] = { ...slot, time: e.target.value };
                          setProp({ slots: next });
                        }}
                        placeholder="06:00"
                        className={`${inputCls} tabular-nums`}
                      />
                      <input
                        type="text"
                        value={slot.title || ''}
                        onChange={(e) => {
                          const next = [...(p.slots || [])];
                          next[idx] = { ...slot, title: e.target.value };
                          setProp({ slots: next });
                        }}
                        placeholder="Slot title"
                        className={`${inputCls} col-span-2`}
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={slot.description || ''}
                      onChange={(e) => {
                        const next = [...(p.slots || [])];
                        next[idx] = { ...slot, description: e.target.value };
                        setProp({ slots: next });
                      }}
                      placeholder="Description"
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Advanced position & size (collapsed by default for non-technical owners) */}
          <details className="mt-2 p-3 bg-stone-50 border border-stone-200 rounded-lg">
            <summary className="text-xs font-medium text-stone-600 cursor-pointer select-none">
              Advanced position &amp; size
            </summary>
            <div className="grid grid-cols-4 gap-2 pt-3">
              <Field label="X">
                <input
                  type="number"
                  min={0}
                  max={12 - selectedBlock.w}
                  value={selectedBlock.x}
                  onChange={(e) => setGeometry('x', e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Y">
                <input
                  type="number"
                  min={0}
                  value={selectedBlock.y}
                  onChange={(e) => setGeometry('y', e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Width">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={selectedBlock.w}
                  onChange={(e) => setGeometry('w', e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Height">
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={selectedBlock.h}
                  onChange={(e) => setGeometry('h', e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
            </div>
          </details>
        </div>
      </aside>
    );
  }

  // Section Inspector
  const sec = selectedSection;
  const setSec = (patch) => onUpdateSection(sec.id, patch);

  return (
    <aside className="w-full bg-white flex flex-col h-full overflow-hidden">
      <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-stone-900">Section Settings</div>
          <div className="text-[11px] text-stone-500">{sec.name}</div>
        </div>
        <button
          type="button"
          onClick={() => onDeleteSection(sec.id)}
          className="px-2.5 py-1 text-[11px] font-medium border border-red-200 text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
        >
          Delete
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
        <Field label="Section Name">
          <input type="text" value={sec.name || ''} onChange={(e) => setSec({ name: e.target.value })} className={inputCls} />
        </Field>

        <Field label="Placement Mode">
          <select
            value={sec.compactMode || 'free'}
            onChange={(e) => setSec({ compactMode: e.target.value })}
            className={inputCls}
          >
            <option value="free">Freeform Placement (Canva-style)</option>
            <option value="vertical">Auto-Pack Upward</option>
          </select>
        </Field>

        <Field label="Background Type">
          <select value={sec.bgType || 'solid'} onChange={(e) => setSec({ bgType: e.target.value })} className={inputCls}>
            <option value="solid">Solid Color</option>
            <option value="gradient">Gradient</option>
            <option value="image">Background Photo</option>
          </select>
        </Field>

        {sec.bgType === 'solid' && (
          <Field label="Background Color (blank = page default)">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={sec.bgColor || '#F7F6F4'}
                onChange={(e) => setSec({ bgColor: e.target.value })}
                className="w-8 h-8 rounded border border-stone-300 cursor-pointer"
              />
              <input
                type="text"
                value={sec.bgColor || ''}
                onChange={(e) => setSec({ bgColor: e.target.value })}
                placeholder="Inherit page bg"
                className={inputCls}
              />
            </div>
          </Field>
        )}

        {sec.bgType === 'gradient' && (
          <Field label="CSS Gradient">
            <input
              type="text"
              value={sec.bgGradient || ''}
              onChange={(e) => setSec({ bgGradient: e.target.value })}
              className={inputCls}
            />
          </Field>
        )}

        {sec.bgType === 'image' && (
          <>
            <Field label="Upload Background Photo">
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => uploadImage(e.target.files?.[0], (url) => setSec({ bgImage: url }))}
                className="text-xs text-stone-600"
              />
            </Field>
            <Field label="Image URL">
              <input
                type="text"
                value={sec.bgImage || ''}
                onChange={(e) => setSec({ bgImage: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label={`Dark Overlay (${Math.round((sec.overlayOpacity || 0) * 100)}%)`}>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={sec.overlayOpacity || 0}
                onChange={(e) => setSec({ overlayOpacity: Number(e.target.value) })}
              />
            </Field>
          </>
        )}

        <Field label="Text Tone">
          <select value={sec.textTone || 'auto'} onChange={(e) => setSec({ textTone: e.target.value })} className={inputCls}>
            <option value="auto">Auto (based on background)</option>
            <option value="dark">Dark Ink</option>
            <option value="light">Light / White</option>
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Padding Y (px)">
            <input
              type="number"
              min={16}
              max={140}
              value={sec.paddingY || 56}
              onChange={(e) => setSec({ paddingY: Number(e.target.value) || 56 })}
              className={`${inputCls} tabular-nums`}
            />
          </Field>
          <Field label="Row Height (px)">
            <input
              type="number"
              min={28}
              max={80}
              value={sec.rowHeight || 44}
              onChange={(e) => setSec({ rowHeight: Number(e.target.value) || 44 })}
              className={`${inputCls} tabular-nums`}
            />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(sec.fullBleed)}
            onChange={(e) => setSec({ fullBleed: e.target.checked })}
          />
          Full-bleed width
        </label>
      </div>
    </aside>
  );
}
