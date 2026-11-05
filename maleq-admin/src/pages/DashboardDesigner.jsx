import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { landingDefaults } from '../config/landingDefaults';
import DashboardSections from '../components/DashboardSections';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

export default function DashboardDesigner({ initialTab = 'hero' }) {
  const [activeSection, setActiveSection] = useState(initialTab === 'slideshow' ? 'slideshow' : (initialTab || 'hero'));
  const [viewportMode, setViewportMode] = useState('desktop'); // 'desktop', 'tablet', 'mobile'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  // Landing Page Configuration State
  const [landingForm, setLandingForm] = useState(landingDefaults);

  // Live Menu Items for Quick Dish Selector in Hero
  const [menuItems, setMenuItems] = useState([]);

  // Slideshow State
  const [slideshowImages, setSlideshowImages] = useState([]);
  const [slideshowForm, setSlideshowForm] = useState({ image_file: null, image_preview: '', alt_text: '' });

  // Company Story State
  const [companyStory, setCompanyStory] = useState(null);
  const [storyForm, setStoryForm] = useState({ title: '', description: '', layout: 'background', image_file: null, image_preview: '' });

  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  // Load all configuration data
  const loadAllConfig = useCallback(async () => {
    try {
      setLoading(true);
      const [slideshowRes, storyRes, configRes, menuRes] = await Promise.all([
        axios.get(`${API_BASE}/api/dashboard/slideshow`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_BASE}/api/dashboard/story`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_BASE}/api/dashboard/config`),
        axios.get(`${API_BASE}/api/orders/menu`).catch(() => ({ data: { items: [] } }))
      ]);

      setSlideshowImages(slideshowRes.data.images || []);
      setLandingForm({ ...landingDefaults, ...(configRes.data.landing || {}) });
      setMenuItems(menuRes.data.items || []);

      if (storyRes.data.story) {
        setCompanyStory(storyRes.data.story);
        setStoryForm({
          title: storyRes.data.story.title || '',
          description: storyRes.data.story.description || '',
          layout: storyRes.data.story.layout || 'background',
          image_file: null,
          image_preview: storyRes.data.story.image_url || ''
        });
      }
      setIsDirty(false);
      setError('');
    } catch (err) {
      console.error('Failed to load dashboard studio config:', err);
      setError('Failed to load website configuration');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAllConfig();
  }, [loadAllConfig]);

  // Handle landing form field change
  const handleFieldChange = (key, value) => {
    setLandingForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  // Save Landing Configuration
  const handleSaveLanding = async () => {
    try {
      setSaving(true);
      setError('');
      await axios.put(`${API_BASE}/api/dashboard/landing`, landingForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Website changes published successfully!');
      setIsDirty(false);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings');
      setTimeout(() => setError(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  // Slideshow Image Handlers
  const handleSlideshowImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSlideshowForm({
          ...slideshowForm,
          image_file: file,
          image_preview: reader.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSlideshowImage = async (e) => {
    e.preventDefault();
    if (!slideshowForm.image_file) {
      setError('Please select an image file first');
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('image', slideshowForm.image_file);
      formData.append('alt_text', slideshowForm.alt_text);

      await axios.post(`${API_BASE}/api/dashboard/slideshow`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSuccess('Promotional banner added successfully');
      setSlideshowForm({ image_file: null, image_preview: '', alt_text: '' });
      setTimeout(() => setSuccess(''), 4000);
      loadAllConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add banner');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlideshowImage = async (id) => {
    if (!confirm('Remove this promotional banner?')) return;
    try {
      setSaving(true);
      await axios.delete(`${API_BASE}/api/dashboard/slideshow/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Banner removed');
      setTimeout(() => setSuccess(''), 3000);
      loadAllConfig();
    } catch {
      setError('Failed to delete banner');
    } finally {
      setSaving(false);
    }
  };

  // Company Story Handlers
  const handleStoryImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStoryForm({
          ...storyForm,
          image_file: file,
          image_preview: reader.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateCompanyStory = async (e) => {
    e.preventDefault();
    if (!storyForm.title.trim() || !storyForm.description.trim()) {
      setError('Story title and description are required');
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('title', storyForm.title);
      formData.append('description', storyForm.description);
      formData.append('layout', storyForm.layout);
      if (storyForm.image_file) {
        formData.append('image', storyForm.image_file);
      }

      await axios.put(`${API_BASE}/api/dashboard/story`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSuccess('Company story updated successfully');
      setTimeout(() => setSuccess(''), 4000);
      loadAllConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save company story');
    } finally {
      setSaving(false);
    }
  };

  // Preset announcement templates
  const applyAnnouncementPreset = (text) => {
    handleFieldChange('announcementText', text);
    handleFieldChange('showAnnouncement', true);
  };

  // Section options for selector tabs
  const sections = [
    { id: 'hero', label: 'Hero & Specials', icon: '👑' },
    { id: 'announcement', label: 'Announcement', icon: '🏷️' },
    { id: 'strip', label: 'Confidence Strip', icon: '🛡️' },
    { id: 'menu', label: 'Menu Discovery', icon: '🍽️' },
    { id: 'planner', label: 'Meal Planner', icon: '👨‍👩‍👧‍👦' },
    { id: 'reservation', label: 'Table Booking', icon: '📅' },
    { id: 'visit', label: 'Hours & Outlets', icon: '📍' },
    { id: 'slideshow', label: 'Banners', icon: '📸' },
    { id: 'story', label: 'Brand Story', icon: '📖' }
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Loading Storefront Studio…</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col space-y-4 pb-12">
      {/* Studio Header Toolbar */}
      <div className="card p-4 bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-[var(--rule)]">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-xl text-[var(--ink)]">Storefront Studio</h1>
            <span className="tag tm font-medium text-xs">Live Visual Editor</span>
            {isDirty && (
              <span className="tag t1 font-medium text-xs animate-pulse">● Unsaved changes</span>
            )}
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Click on any section in the preview to edit, or adjust controls in the inspector panel.
          </p>
        </div>

        {/* Viewport & Action Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Viewport Switcher */}
          <div className="stepper bg-white" style={{ height: '36px' }}>
            <button
              type="button"
              className={viewportMode === 'desktop' ? 'bg-[#f4f1ec] font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}
              onClick={() => setViewportMode('desktop')}
              title="Desktop View"
              style={{ width: '42px', height: '34px', fontSize: '13px' }}
            >
              💻
            </button>
            <button
              type="button"
              className={viewportMode === 'tablet' ? 'bg-[#f4f1ec] font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}
              onClick={() => setViewportMode('tablet')}
              title="Tablet View"
              style={{ width: '42px', height: '34px', fontSize: '13px' }}
            >
              📱
            </button>
            <button
              type="button"
              className={viewportMode === 'mobile' ? 'bg-[#f4f1ec] font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}
              onClick={() => setViewportMode('mobile')}
              title="Mobile View"
              style={{ width: '42px', height: '34px', fontSize: '13px' }}
            >
              📲
            </button>
          </div>

          {/* Discard Changes */}
          <button
            type="button"
            className="btn outline"
            disabled={!isDirty || saving}
            onClick={loadAllConfig}
            style={{ height: '36px', padding: '0 14px', fontSize: '13px' }}
          >
            Discard
          </button>

          {/* Publish Changes */}
          <button
            type="button"
            className="btn accent"
            disabled={!isDirty || saving}
            onClick={handleSaveLanding}
            style={{ height: '36px', padding: '0 18px', fontSize: '13px' }}
          >
            {saving ? 'Publishing…' : 'Publish to Storefront'}
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="tag tl text-sm py-2 px-3 rounded w-full justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="font-bold">✕</button>
        </div>
      )}
      {success && (
        <div className="tag t2 text-sm py-2 px-3 rounded w-full justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess('')} className="font-bold">✕</button>
        </div>
      )}

      {/* Main Studio Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Rendered Interactive Storefront (8 cols) */}
        <div className="lg:col-span-8 flex flex-col items-center">
          <div
            className={`transition-all duration-300 w-full overflow-hidden border border-[var(--rule)] rounded-xl bg-[var(--ground)] shadow-sm ${
              viewportMode === 'mobile'
                ? 'max-w-[400px]'
                : viewportMode === 'tablet'
                ? 'max-w-[768px]'
                : 'max-w-full'
            }`}
          >
            {/* Mock Browser Header */}
            <div className="bg-[#EAE6DF] px-4 py-2 flex items-center justify-between border-b border-[var(--rule)] text-xs text-[var(--muted)] select-none">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
              </div>
              <div className="bg-white/80 rounded px-4 py-0.5 text-[11px] font-mono text-[var(--ink)]">
                maleqcuisine.com/customer/dashboard
              </div>
              <span className="capitalize text-[11px] font-medium">{viewportMode}</span>
            </div>

            {/* Interactive Live Storefront with Section Selectors */}
            <div className="relative">
              <DashboardSections
                key={JSON.stringify(landingForm)}
                editable={true}
                onSelectSection={(sec) => setActiveSection(sec)}
              />
            </div>
          </div>
        </div>

        {/* Right Column: Contextual Section Inspector (4 cols) */}
        <div className="lg:col-span-4 sticky top-6">
          <div className="card p-5 bg-white border-[var(--rule)] space-y-5">
            {/* Section Switcher Tabs */}
            <div>
              <label className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider block mb-2">
                Active Section Inspector
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5F3EF] rounded-lg border border-[var(--rule)]">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded text-center transition-all ${
                      activeSection === sec.id
                        ? 'bg-white text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span className="mr-1">{sec.icon}</span>
                    <span>{sec.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <hr className="border-[var(--rule)]" />

            {/* Inspector Content by Section */}

            {/* SECTION 1: HERO & FEATURED SPECIAL */}
            {activeSection === 'hero' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Hero & Special</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showHero !== false}
                      onChange={(e) => handleFieldChange('showHero', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <label className="fld">
                  Headline (Source Serif 4)
                  <input
                    value={landingForm.heroTitle || ''}
                    onChange={(e) => handleFieldChange('heroTitle', e.target.value)}
                    placeholder="A table for the whole family."
                  />
                </label>

                <label className="fld">
                  Subtitle
                  <textarea
                    rows={3}
                    value={landingForm.heroDescription || ''}
                    onChange={(e) => handleFieldChange('heroDescription', e.target.value)}
                    className="w-full border border-[#cfc9c0] rounded-lg p-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                    placeholder="Fresh dishes cooked to order..."
                  />
                </label>

                {/* Quick Dish Selector from Menu DB */}
                <div className="p-3 bg-[var(--ground)] rounded-lg border border-[var(--rule)] space-y-2">
                  <span className="text-xs font-semibold text-[var(--ink)] block">
                    Featured Dish Card ("Most ordered tonight")
                  </span>
                  {menuItems.length > 0 && (
                    <div className="fld mb-2">
                      <span className="text-xs text-[var(--muted)]">Pick from Menu Database:</span>
                      <select
                        onChange={(e) => {
                          const selected = menuItems.find((m) => String(m.id) === e.target.value);
                          if (selected) {
                            handleFieldChange('heroDishName', selected.name);
                            handleFieldChange('heroDishPrice', String(selected.price));
                          }
                        }}
                        className="w-full border border-[#cfc9c0] rounded-lg p-2 text-xs bg-white"
                        defaultValue=""
                      >
                        <option value="" disabled>-- Select a live dish --</option>
                        {menuItems.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — RM {parseFloat(m.price).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <label className="fld m-0">
                      Dish Name
                      <input
                        value={landingForm.heroDishName || ''}
                        onChange={(e) => handleFieldChange('heroDishName', e.target.value)}
                        placeholder="Nasi Lemak Ayam"
                      />
                    </label>
                    <label className="fld m-0">
                      Price (RM)
                      <input
                        value={landingForm.heroDishPrice || ''}
                        onChange={(e) => handleFieldChange('heroDishPrice', e.target.value)}
                        placeholder="18.90"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="fld m-0">
                    Order CTA Label
                    <input
                      value={landingForm.heroOrderButton || ''}
                      onChange={(e) => handleFieldChange('heroOrderButton', e.target.value)}
                      placeholder="Reserve a table"
                    />
                  </label>
                  <label className="fld m-0">
                    Menu CTA Label
                    <input
                      value={landingForm.heroMenuButton || ''}
                      onChange={(e) => handleFieldChange('heroMenuButton', e.target.value)}
                      placeholder="View menu"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* SECTION 2: ANNOUNCEMENT BAR */}
            {activeSection === 'announcement' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Top Announcement Bar</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showAnnouncement !== false}
                      onChange={(e) => handleFieldChange('showAnnouncement', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <label className="fld">
                  Announcement Message
                  <input
                    value={landingForm.announcementText || ''}
                    onChange={(e) => handleFieldChange('announcementText', e.target.value)}
                    placeholder="Lunch set from RM 15. Weekdays 11:00 to 15:00."
                  />
                </label>

                {/* Quick 1-Click Presets */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--muted)]">Quick Presets:</span>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyAnnouncementPreset('Freshly prepared meals · Delivery lunch 11:30–13:00 & evening 14:00–16:00 · Open daily until 10pm')}
                      className="btn outline text-xs justify-start text-left h-auto py-1.5 px-2.5"
                    >
                      🍱 Daily Service Hours & Delivery Times
                    </button>
                    <button
                      type="button"
                      onClick={() => applyAnnouncementPreset('Public Holiday Notice: Open as usual until 10pm. Reservations recommended.')}
                      className="btn outline text-xs justify-start text-left h-auto py-1.5 px-2.5"
                    >
                      🎉 Holiday Operating Notice
                    </button>
                    <button
                      type="button"
                      onClick={() => applyAnnouncementPreset('Weekday Lunch Set from RM 15. Free iced tea with every signature main.')}
                      className="btn outline text-xs justify-start text-left h-auto py-1.5 px-2.5"
                    >
                      ⭐ Weekday Lunch Set Promotion
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 3: CONFIDENCE STRIP */}
            {activeSection === 'strip' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Confidence Strip</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showStrip !== false}
                      onChange={(e) => handleFieldChange('showStrip', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="space-y-3">
                  <div className="p-3 bg-[var(--ground)] rounded border border-[var(--rule)] space-y-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">Pillar 1: Operational Status</span>
                    <input
                      value={landingForm.stripItem1Title || ''}
                      onChange={(e) => handleFieldChange('stripItem1Title', e.target.value)}
                      placeholder="Open today"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white mb-1"
                    />
                    <input
                      value={landingForm.stripItem1Sub || ''}
                      onChange={(e) => handleFieldChange('stripItem1Sub', e.target.value)}
                      placeholder="Lunch & dinner service until 10:00pm"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white"
                    />
                  </div>

                  <div className="p-3 bg-[var(--ground)] rounded border border-[var(--rule)] space-y-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">Pillar 2: Family Welcoming</span>
                    <input
                      value={landingForm.stripItem2Title || ''}
                      onChange={(e) => handleFieldChange('stripItem2Title', e.target.value)}
                      placeholder="Made for families"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white mb-1"
                    />
                    <input
                      value={landingForm.stripItem2Sub || ''}
                      onChange={(e) => handleFieldChange('stripItem2Sub', e.target.value)}
                      placeholder="Kids' menu, high chairs, room for strollers"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white"
                    />
                  </div>

                  <div className="p-3 bg-[var(--ground)] rounded border border-[var(--rule)] space-y-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">Pillar 3: Dietary Care</span>
                    <input
                      value={landingForm.stripItem3Title || ''}
                      onChange={(e) => handleFieldChange('stripItem3Title', e.target.value)}
                      placeholder="Authentic & Halal"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white mb-1"
                    />
                    <input
                      value={landingForm.stripItem3Sub || ''}
                      onChange={(e) => handleFieldChange('stripItem3Sub', e.target.value)}
                      placeholder="House-ground spices, ingredient care on request"
                      className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: MENU DISCOVERY */}
            {activeSection === 'menu' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Menu Section</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showMenuSection !== false}
                      onChange={(e) => handleFieldChange('showMenuSection', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <label className="fld">
                  Section Title
                  <input
                    value={landingForm.menuTitle || ''}
                    onChange={(e) => handleFieldChange('menuTitle', e.target.value)}
                    placeholder="Our kitchen menu"
                  />
                </label>

                <label className="fld">
                  Section Subtitle
                  <input
                    value={landingForm.menuDescription || ''}
                    onChange={(e) => handleFieldChange('menuDescription', e.target.value)}
                    placeholder="Cooked to order. Mild by default..."
                  />
                </label>

                <p className="text-xs text-[var(--muted)]">
                  Dishes are automatically synced with your Menu Catalog. Manage dish prices, photos, and categories in the Menu Manager tab.
                </p>
              </div>
            )}

            {/* SECTION 5: FAMILY MEAL PLANNER */}
            {activeSection === 'planner' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Family Meal Planner</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showMealPlanner !== false}
                      onChange={(e) => handleFieldChange('showMealPlanner', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  The Meal Planner helps larger families and groups decide their order size with adult and child steppers.
                </p>

                <div className="p-3 bg-[var(--accent-soft)] rounded-lg text-xs text-[var(--accent)]">
                  💡 <b>Pro Tip:</b> If your kitchen is experiencing high rush hour, you can temporarily uncheck <b>Visible</b> to direct guests to order individual dishes.
                </div>
              </div>
            )}

            {/* SECTION 6: TABLE RESERVATION */}
            {activeSection === 'reservation' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Table Reservations</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showReservation !== false}
                      onChange={(e) => handleFieldChange('showReservation', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  Allows customers to request a dining table directly from the storefront without calling.
                </p>

                <div className="p-3 bg-[#E4ECF7] rounded-lg text-xs text-[var(--new)]">
                  📌 <b>Tip:</b> If fully booked for the night, disable this section with one click.
                </div>
              </div>
            )}

            {/* SECTION 7: HOURS & OUTLETS */}
            {activeSection === 'visit' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Visit & Branch Hours</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showVisit !== false}
                      onChange={(e) => handleFieldChange('showVisit', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  Displays customer reviews, operating hours for each day of the week, and the active outlet address.
                </p>

                <p className="text-xs text-[var(--muted)]">
                  To edit branch addresses or phone numbers, navigate to <b>Outlets Directory</b> in the sidebar.
                </p>
              </div>
            )}

            {/* SECTION 8: PROMOTIONAL BANNERS */}
            {activeSection === 'slideshow' && (
              <div className="space-y-4">
                <h3 className="font-semibold text-base text-[var(--ink)]">Promotional Banners</h3>

                {/* Upload Banner */}
                <form onSubmit={handleAddSlideshowImage} className="space-y-3 p-3 bg-[var(--ground)] rounded-lg border border-[var(--rule)]">
                  <span className="text-xs font-semibold text-[var(--ink)] block">Add Promotional Banner</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSlideshowImageChange}
                    className="text-xs w-full"
                  />
                  {slideshowForm.image_preview && (
                    <img
                      src={slideshowForm.image_preview}
                      alt="Preview"
                      className="w-full h-24 object-cover rounded border border-[var(--rule)]"
                    />
                  )}
                  <input
                    value={slideshowForm.alt_text}
                    onChange={(e) => setSlideshowForm({ ...slideshowForm, alt_text: e.target.value })}
                    placeholder="Banner description (alt text)"
                    className="w-full border border-[#cfc9c0] rounded p-1.5 text-xs bg-white"
                  />
                  <button type="submit" disabled={saving} className="btn accent sm w-full">
                    Upload Banner
                  </button>
                </form>

                {/* Existing Banners */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[var(--muted)]">Active Banners ({slideshowImages.length})</span>
                  {slideshowImages.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">No custom banner uploaded. Default illustration is shown.</p>
                  ) : (
                    slideshowImages.map((img) => (
                      <div key={img.id} className="flex items-center justify-between gap-3 p-2 bg-[var(--ground)] rounded border border-[var(--rule)]">
                        <img
                          src={getImageUrl(img.image_url)}
                          alt={img.alt_text}
                          className="w-16 h-10 object-cover rounded"
                        />
                        <span className="text-xs truncate flex-1">{img.alt_text || 'Banner'}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlideshowImage(img.id)}
                          className="text-xs text-[var(--late)] hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SECTION 9: BRAND STORY */}
            {activeSection === 'story' && (
              <form onSubmit={handleUpdateCompanyStory} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Brand Story Snippet</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showStorySection !== false}
                      onChange={(e) => handleFieldChange('showStorySection', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <label className="fld">
                  Story Title
                  <input
                    value={storyForm.title}
                    onChange={(e) => setStoryForm({ ...storyForm, title: e.target.value })}
                    placeholder="Cerita Dapur Maleq"
                    required
                  />
                </label>

                <label className="fld">
                  Description
                  <textarea
                    rows={4}
                    value={storyForm.description}
                    onChange={(e) => setStoryForm({ ...storyForm, description: e.target.value })}
                    className="w-full border border-[#cfc9c0] rounded-lg p-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                    placeholder="Batik roots, coastal calm..."
                    required
                  />
                </label>

                <div>
                  <label className="text-xs font-semibold text-[var(--muted)] block mb-1">Story Photo</label>
                  <input type="file" accept="image/*" onChange={handleStoryImageChange} className="text-xs w-full mb-2" />
                  {storyForm.image_preview && (
                    <img
                      src={getImageUrl(storyForm.image_preview)}
                      alt="Story preview"
                      className="w-full h-24 object-cover rounded border border-[var(--rule)]"
                    />
                  )}
                </div>

                <button type="submit" disabled={saving} className="btn accent sm w-full">
                  Save Story Changes
                </button>
              </form>
            )}

            {/* Sticky Save Bar at Bottom of Inspector */}
            <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between">
              <span className="text-xs text-[var(--muted)]">
                {isDirty ? 'Unsaved edits in studio' : 'All changes saved'}
              </span>
              <button
                type="button"
                className="btn accent"
                disabled={!isDirty || saving}
                onClick={handleSaveLanding}
                style={{ height: '36px', padding: '0 18px', fontSize: '13px' }}
              >
                {saving ? 'Publishing…' : 'Publish Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
