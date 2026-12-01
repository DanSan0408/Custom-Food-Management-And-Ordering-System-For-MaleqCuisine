import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { landingDefaults } from '../config/landingDefaults';
import DashboardSections from '../components/DashboardSections';
import { StoryExperience } from './CompanyStoryPage';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

function DeviceIcon({ mode }) {
  if (mode === 'desktop') {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    );
  }
  if (mode === 'tablet') {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <path d="M12 18h.01" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}

export default function DashboardDesigner({ initialTab = 'hero' }) {
  const [pageTarget, setPageTarget] = useState('home'); // 'home' | 'story'
  const [activeSection, setActiveSection] = useState(
    initialTab === 'story' ? 'story' : initialTab || 'hero'
  );
  const [viewportMode, setViewportMode] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  // Landing Page Editable Copy State
  const [landingForm, setLandingForm] = useState(landingDefaults);
  const [menuItems, setMenuItems] = useState([]);

  // Home Story Snippet (id = 1)
  const [storyForm, setStoryForm] = useState({
    title: '',
    description: '',
    layout: 'background',
    image_file: null,
    image_preview: ''
  });

  // Existing Story Page Chapters (id > 1) — Edit Only
  const [fullChapters, setFullChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState(null);
  const [chapterForm, setChapterForm] = useState({
    title: '',
    description: '',
    image_file: null,
    image_preview: ''
  });

  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  const loadAllConfig = useCallback(async () => {
    try {
      const [storyRes, fullStoryRes, configRes, menuRes] = await Promise.all([
        axios.get(`${API_BASE}/api/dashboard/story`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios
          .get(`${API_BASE}/api/dashboard/story?type=full`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          .catch(() => ({ data: { story: [] } })),
        axios.get(`${API_BASE}/api/dashboard/config`),
        axios.get(`${API_BASE}/api/orders/menu`).catch(() => ({ data: { items: [] } }))
      ]);

      setLandingForm({ ...landingDefaults, ...(configRes.data.landing || {}) });
      setMenuItems(menuRes.data.items || []);

      if (storyRes.data.story) {
        setStoryForm({
          title: storyRes.data.story.title || '',
          description: storyRes.data.story.description || '',
          layout: storyRes.data.story.layout || 'background',
          image_file: null,
          image_preview: storyRes.data.story.image_url || ''
        });
      }

      const existingChapters = Array.isArray(fullStoryRes.data?.story)
        ? fullStoryRes.data.story
        : configRes.data?.fullStory || [];
      setFullChapters(existingChapters);

      if (existingChapters.length > 0) {
        const first = existingChapters[0];
        setSelectedChapterId(first.id);
        setChapterForm({
          title: first.title || '',
          description: first.description || '',
          image_file: null,
          image_preview: first.image_url || ''
        });
      }

      setIsDirty(false);
      setError('');
    } catch (err) {
      console.error('Failed to load storefront editor config:', err);
      setError('Failed to load website configuration');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const init = async () => {
      await loadAllConfig();
    };
    init();
  }, [loadAllConfig]);

  const handleFieldChange = (key, value) => {
    setLandingForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSaveLanding = async () => {
    try {
      setSaving(true);
      setError('');
      await axios.put(`${API_BASE}/api/dashboard/landing`, landingForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Storefront changes published!');
      setIsDirty(false);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish changes');
      setTimeout(() => setError(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleStoryImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStoryForm((prev) => ({
          ...prev,
          image_file: file,
          image_preview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateHomeStory = async (e) => {
    e.preventDefault();
    if (!storyForm.title.trim() || !storyForm.description.trim()) {
      setError('Story title and description are required');
      return;
    }

    try {
      setSaving(true);
      setError('');
      const formData = new FormData();
      formData.append('title', storyForm.title);
      formData.append('description', storyForm.description);
      formData.append('layout', storyForm.layout || 'background');
      if (storyForm.image_file) {
        formData.append('image', storyForm.image_file);
      }

      await axios.put(`${API_BASE}/api/dashboard/story`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSuccess('Home story updated!');
      setTimeout(() => setSuccess(''), 4000);
      loadAllConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update home story');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectChapter = (chapter) => {
    setSelectedChapterId(chapter.id);
    setChapterForm({
      title: chapter.title || '',
      description: chapter.description || '',
      image_file: null,
      image_preview: chapter.image_url || ''
    });
  };

  const handleChapterImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setChapterForm((prev) => ({
          ...prev,
          image_file: file,
          image_preview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateChapter = async (e) => {
    e.preventDefault();
    if (!selectedChapterId) return;
    if (!chapterForm.title.trim() || !chapterForm.description.trim()) {
      setError('Chapter title and description are required');
      return;
    }

    try {
      setSaving(true);
      setError('');
      const formData = new FormData();
      formData.append('type', 'full');
      formData.append('id', selectedChapterId);
      formData.append('title', chapterForm.title);
      formData.append('description', chapterForm.description);
      if (chapterForm.image_file) {
        formData.append('image', chapterForm.image_file);
      }

      await axios.put(`${API_BASE}/api/dashboard/story`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSuccess('Story chapter updated!');
      setTimeout(() => setSuccess(''), 4000);
      loadAllConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update story chapter');
    } finally {
      setSaving(false);
    }
  };

  const applyAnnouncementPreset = (text) => {
    handleFieldChange('announcementText', text);
    handleFieldChange('showAnnouncement', true);
  };

  const homeSections = [
    { id: 'hero', label: 'Hero' },
    { id: 'announcement', label: 'Notice' },
    { id: 'strip', label: 'Trust Bar' },
    { id: 'story', label: 'Home Story' },
    { id: 'fulfillment', label: 'Order & Menu' },
    { id: 'planner', label: 'Booking' }
  ];

  const storySections = [
    { id: 'story-intro', label: 'Story Hero' },
    { id: 'story-chapters', label: 'Chapters' }
  ];

  const switchPageTarget = (target) => {
    setPageTarget(target);
    if (target === 'story') {
      setActiveSection('story-intro');
    } else {
      setActiveSection('hero');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Loading Page Editor…</p>
      </div>
    );
  }

  const liveChaptersPreview = fullChapters.map((ch) =>
    ch.id === selectedChapterId
      ? {
          ...ch,
          title: chapterForm.title || ch.title,
          description: chapterForm.description || ch.description,
          image_url: chapterForm.image_preview || ch.image_url
        }
      : ch
  );

  return (
    <div className="w-full flex flex-col space-y-4 pb-12">
      {/* Studio Header Toolbar */}
      <div className="card p-4 bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-[var(--rule)]">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-semibold text-lg text-[var(--ink)]">Website Page Editor</h1>
              {isDirty && (
                <span className="tag t1 font-medium text-xs">● Unsaved text edits</span>
              )}
            </div>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Edit existing headlines, copy, featured dish, and images. Click any section in the preview to focus it.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Home Page vs Story Page Switcher */}
          <div className="bg-[var(--ground)] p-1 rounded-lg border border-[var(--rule)] flex items-center gap-1">
            <button
              type="button"
              onClick={() => switchPageTarget('home')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                pageTarget === 'home' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Home Page
            </button>
            <button
              type="button"
              onClick={() => switchPageTarget('story')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                pageTarget === 'story' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Story Page
            </button>
          </div>

          {/* Viewport Switcher */}
          <div className="bg-[var(--ground)] p-1 rounded-lg border border-[var(--rule)] flex items-center gap-1">
            {['desktop', 'tablet', 'mobile'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewportMode(mode)}
                title={`${mode} preview`}
                aria-label={`${mode} preview`}
                className={`w-8 h-7 rounded-md flex items-center justify-center transition-colors ${
                  viewportMode === mode
                    ? 'bg-white text-[var(--ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <DeviceIcon mode={mode} />
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn outline sm"
            disabled={!isDirty || saving}
            onClick={loadAllConfig}
          >
            Discard
          </button>

          <button
            type="button"
            className="btn accent sm"
            disabled={!isDirty || saving}
            onClick={handleSaveLanding}
          >
            {saving ? 'Publishing…' : 'Publish edits'}
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="tag tl text-sm py-2 px-3 rounded-lg w-full justify-between" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="font-bold">
            ✕
          </button>
        </div>
      )}
      {success && (
        <div className="tag t2 text-sm py-2 px-3 rounded-lg w-full justify-between" role="status">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess('')} className="font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Main Studio Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Interactive Preview */}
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
            {/* Browser Bar */}
            <div className="bg-[#EAE6DF] px-4 py-2 flex items-center justify-between border-b border-[var(--rule)] text-xs text-[var(--muted)] select-none">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D6D0C7]" />
              </div>
              <div className="bg-white/85 rounded px-4 py-0.5 text-[11px] font-mono text-[var(--ink)]">
                {pageTarget === 'home' ? 'maleqcuisine.com/customer/dashboard' : 'maleqcuisine.com/customer/story'}
              </div>
              <span className="capitalize text-[11px] font-medium">{viewportMode}</span>
            </div>

            {pageTarget === 'home' ? (
              <DashboardSections
                editable={true}
                previewLanding={landingForm}
                previewStory={{
                  title: storyForm.title,
                  description: storyForm.description,
                  image_url: storyForm.image_preview
                }}
                onSelectSection={(sec) => {
                  if (sec === 'menu' || sec === 'fulfillment') setActiveSection('fulfillment');
                  else if (sec === 'reservation' || sec === 'visit' || sec === 'planner') setActiveSection('planner');
                  else setActiveSection(sec);
                }}
              />
            ) : (
              <StoryExperience
                editable={true}
                landing={landingForm}
                chaptersInput={liveChaptersPreview}
                onSelectChapter={(ch) => {
                  setActiveSection('story-chapters');
                  if (ch.id && typeof ch.id === 'number') {
                    handleSelectChapter(ch);
                  }
                }}
              />
            )}
          </div>
        </div>

        {/* Right Column: Contextual Edit-Only Inspector */}
        <div className="lg:col-span-4 sticky top-4">
          <div className="card p-5 bg-white border-[var(--rule)] space-y-5">
            {/* Section Tabs */}
            <div>
              <span className="text-xs font-semibold text-[var(--muted)] block mb-2">
                {pageTarget === 'home' ? 'Edit Home Page Section' : 'Edit Story Page Section'}
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--ground)] rounded-lg border border-[var(--rule)]">
                {(pageTarget === 'home' ? homeSections : storySections).map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md text-center transition-all ${
                      activeSection === sec.id
                        ? 'bg-white text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            </div>

            <hr className="border-[var(--rule)]" />

            {/* HOME PAGE INSPECTORS */}
            {pageTarget === 'home' && activeSection === 'hero' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Hero & Spotlight Dish</h3>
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
                  Headline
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
                    placeholder="Fresh dishes cooked to order..."
                  />
                </label>

                <div className="p-3 bg-[var(--ground)] rounded-lg border border-[var(--rule)] space-y-2.5">
                  <span className="text-xs font-semibold text-[var(--ink)] block">
                    Spotlight Dish Card
                  </span>
                  {menuItems.length > 0 && (
                    <label className="fld mb-1">
                      <span className="text-xs text-[var(--muted)]">Pick from Menu</span>
                      <select
                        onChange={(e) => {
                          const selected = menuItems.find((m) => String(m.id) === e.target.value);
                          if (selected) {
                            handleFieldChange('heroDishName', selected.name);
                            handleFieldChange('heroDishPrice', String(selected.price));
                            if (selected.description) {
                              handleFieldChange('heroDishDesc', selected.description);
                            }
                          }
                        }}
                        defaultValue=""
                      >
                        <option value="" disabled>
                          -- Select a dish --
                        </option>
                        {menuItems.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — RM {parseFloat(m.price).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <label className="fld m-0">
                      Dish Name
                      <input
                        value={landingForm.heroDishName || ''}
                        onChange={(e) => handleFieldChange('heroDishName', e.target.value)}
                      />
                    </label>
                    <label className="fld m-0">
                      Price (RM)
                      <input
                        value={landingForm.heroDishPrice || ''}
                        onChange={(e) => handleFieldChange('heroDishPrice', e.target.value)}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="fld m-0">
                    Primary CTA
                    <input
                      value={landingForm.heroOrderButton || ''}
                      onChange={(e) => handleFieldChange('heroOrderButton', e.target.value)}
                    />
                  </label>
                  <label className="fld m-0">
                    Secondary CTA
                    <input
                      value={landingForm.heroMenuButton || ''}
                      onChange={(e) => handleFieldChange('heroMenuButton', e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}

            {pageTarget === 'home' && activeSection === 'announcement' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Announcement Bar</h3>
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
                  Banner Text
                  <input
                    value={landingForm.announcementText || ''}
                    onChange={(e) => handleFieldChange('announcementText', e.target.value)}
                    placeholder="Lunch set from RM 15. Weekdays 11:00 to 15:00."
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--muted)] block">Quick Copy Presets</span>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        applyAnnouncementPreset(
                          'Freshly prepared meals · Delivery lunch 11:30–13:00 & evening 14:00–16:00 · Open daily until 10pm'
                        )
                      }
                      className="btn outline text-xs justify-start text-left h-auto py-2 px-3"
                    >
                      Daily Service Hours & Delivery Windows
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyAnnouncementPreset(
                          'Public Holiday Notice: Open as usual until 10pm. Reservations recommended.'
                        )
                      }
                      className="btn outline text-xs justify-start text-left h-auto py-2 px-3"
                    >
                      Holiday Operating Notice
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyAnnouncementPreset(
                          'Weekday Lunch Set from RM 15. Free iced tea with every signature main.'
                        )
                      }
                      className="btn outline text-xs justify-start text-left h-auto py-2 px-3"
                    >
                      Weekday Lunch Set Promotion
                    </button>
                  </div>
                </div>
              </div>
            )}

            {pageTarget === 'home' && activeSection === 'strip' && (
              <div className="space-y-3">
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

                {[1, 2, 3].map((n) => (
                  <div key={n} className="p-3 bg-[var(--ground)] rounded-lg border border-[var(--rule)] space-y-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">Pillar {n}</span>
                    <input
                      value={landingForm[`stripItem${n}Title`] || ''}
                      onChange={(e) => handleFieldChange(`stripItem${n}Title`, e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                    />
                    <input
                      value={landingForm[`stripItem${n}Sub`] || ''}
                      onChange={(e) => handleFieldChange(`stripItem${n}Sub`, e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                    />
                  </div>
                ))}
              </div>
            )}

            {pageTarget === 'home' && activeSection === 'story' && (
              <form onSubmit={handleUpdateHomeStory} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Home Story Section</h3>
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
                    onChange={(e) => setStoryForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Cerita Dapur Maleq"
                    required
                  />
                </label>

                <label className="fld">
                  Story Summary
                  <textarea
                    rows={4}
                    value={storyForm.description}
                    onChange={(e) => setStoryForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Every dish begins before sunrise..."
                    required
                  />
                </label>

                <label className="fld">
                  Button Label
                  <input
                    value={landingForm.storyButton || ''}
                    onChange={(e) => handleFieldChange('storyButton', e.target.value)}
                    placeholder="Read our full story"
                  />
                </label>

                <div>
                  <span className="text-xs font-semibold text-[var(--muted)] block mb-1.5">Replace Story Photo</span>
                  <input type="file" accept="image/*" onChange={handleStoryImageChange} className="text-xs w-full mb-2" />
                  {storyForm.image_preview && (
                    <img
                      src={getImageUrl(storyForm.image_preview)}
                      alt="Story preview"
                      className="w-full h-24 object-cover rounded-lg border border-[var(--rule)]"
                    />
                  )}
                </div>

                <button type="submit" disabled={saving} className="btn accent sm w-full">
                  {saving ? 'Saving…' : 'Save Home Story'}
                </button>
              </form>
            )}

            {pageTarget === 'home' && activeSection === 'fulfillment' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[var(--ink)]">Order Methods & Menu</h3>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={landingForm.showOrderSection !== false}
                      onChange={(e) => handleFieldChange('showOrderSection', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Order Cards</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="fld m-0">
                    Section Heading
                    <input
                      value={landingForm.orderTitle || ''}
                      onChange={(e) => handleFieldChange('orderTitle', e.target.value)}
                    />
                  </label>
                  <label className="fld m-0">
                    Accent Phrase
                    <input
                      value={landingForm.orderAccent || ''}
                      onChange={(e) => handleFieldChange('orderAccent', e.target.value)}
                    />
                  </label>
                </div>

                <div className="space-y-2 p-3 rounded-lg bg-[var(--ground)] border border-[var(--rule)]">
                  <span className="text-xs font-semibold text-[var(--ink)] block">Fulfillment Card Copy</span>
                  <input
                    value={landingForm.deliveryDescription || ''}
                    onChange={(e) => handleFieldChange('deliveryDescription', e.target.value)}
                    placeholder="Delivery description"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                  <input
                    value={landingForm.pickupDescription || ''}
                    onChange={(e) => handleFieldChange('pickupDescription', e.target.value)}
                    placeholder="Pickup description"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                  <input
                    value={landingForm.dineInDescription || ''}
                    onChange={(e) => handleFieldChange('dineInDescription', e.target.value)}
                    placeholder="Dine-in description"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--rule)]">
                  <span className="text-xs font-semibold text-[var(--ink)]">Menu Discovery Section</span>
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
                  Menu Title
                  <input
                    value={landingForm.menuTitle || ''}
                    onChange={(e) => handleFieldChange('menuTitle', e.target.value)}
                  />
                </label>

                <label className="fld">
                  Menu Subtitle
                  <input
                    value={landingForm.menuDescription || ''}
                    onChange={(e) => handleFieldChange('menuDescription', e.target.value)}
                  />
                </label>
              </div>
            )}

            {pageTarget === 'home' && activeSection === 'planner' && (
              <div className="space-y-4">
                <h3 className="font-semibold text-base text-[var(--ink)]">Planner, Booking & Hours</h3>

                <div className="p-3 rounded-lg bg-[var(--ground)] border border-[var(--rule)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)]">Family Meal Planner</span>
                    <input
                      type="checkbox"
                      checked={landingForm.showMealPlanner !== false}
                      onChange={(e) => handleFieldChange('showMealPlanner', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                  </div>
                  <input
                    value={landingForm.plannerTitle || ''}
                    onChange={(e) => handleFieldChange('plannerTitle', e.target.value)}
                    placeholder="Plan your family meal"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                  <input
                    value={landingForm.plannerDescription || ''}
                    onChange={(e) => handleFieldChange('plannerDescription', e.target.value)}
                    placeholder="Subtitle"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                </div>

                <div className="p-3 rounded-lg bg-[var(--ground)] border border-[var(--rule)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)]">Table Reservations</span>
                    <input
                      type="checkbox"
                      checked={landingForm.showReservation !== false}
                      onChange={(e) => handleFieldChange('showReservation', e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                  </div>
                  <input
                    value={landingForm.reservationTitle || ''}
                    onChange={(e) => handleFieldChange('reservationTitle', e.target.value)}
                    placeholder="Reserve a table"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                  <input
                    value={landingForm.reservationDescription || ''}
                    onChange={(e) => handleFieldChange('reservationDescription', e.target.value)}
                    placeholder="Subtitle"
                    className="w-full h-9 px-2.5 border border-[#cfc9c0] rounded-lg text-xs bg-white"
                  />
                </div>

                <label className="flex items-center justify-between p-3 rounded-lg bg-[var(--ground)] border border-[var(--rule)] cursor-pointer">
                  <span className="text-xs font-semibold text-[var(--ink)]">Guest Quotes & Visit Hours</span>
                  <input
                    type="checkbox"
                    checked={landingForm.showVisit !== false}
                    onChange={(e) => handleFieldChange('showVisit', e.target.checked)}
                    className="rounded accent-[var(--accent)]"
                  />
                </label>
              </div>
            )}

            {/* STORY PAGE INSPECTORS (EDIT ONLY) */}
            {pageTarget === 'story' && activeSection === 'story-intro' && (
              <div className="space-y-4">
                <h3 className="font-semibold text-base text-[var(--ink)]">Story Page Hero & Quote</h3>

                <label className="fld">
                  Story Headline
                  <input
                    value={landingForm.storyHeroTitle || ''}
                    onChange={(e) => handleFieldChange('storyHeroTitle', e.target.value)}
                    placeholder="A table for everyone."
                  />
                </label>

                <label className="fld">
                  Opening Summary
                  <textarea
                    rows={3}
                    value={landingForm.storyHeroDescription || ''}
                    onChange={(e) => handleFieldChange('storyHeroDescription', e.target.value)}
                  />
                </label>

                <label className="fld">
                  Kitchen Philosophy Quote
                  <textarea
                    rows={2}
                    value={landingForm.storyQuote || ''}
                    onChange={(e) => handleFieldChange('storyQuote', e.target.value)}
                  />
                </label>

                <label className="fld">
                  Quote Attribution
                  <input
                    value={landingForm.storyQuoteAuthor || ''}
                    onChange={(e) => handleFieldChange('storyQuoteAuthor', e.target.value)}
                  />
                </label>
              </div>
            )}

            {pageTarget === 'story' && activeSection === 'story-chapters' && (
              <div className="space-y-4">
                <h3 className="font-semibold text-base text-[var(--ink)]">Edit Existing Chapters</h3>

                {fullChapters.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[var(--ground)] border border-[var(--rule)] text-xs text-[var(--muted)] leading-relaxed">
                    The Story Page is displaying its curated default heritage chapters. You can customize the Story Hero & Quote in the Story Hero tab.
                  </div>
                ) : (
                  <form onSubmit={handleUpdateChapter} className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {fullChapters.map((ch, idx) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleSelectChapter(ch)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            selectedChapterId === ch.id
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Chapter {idx + 1}
                        </button>
                      ))}
                    </div>

                    <label className="fld">
                      Chapter Title
                      <input
                        value={chapterForm.title}
                        onChange={(e) => setChapterForm((prev) => ({ ...prev, title: e.target.value }))}
                        required
                      />
                    </label>

                    <label className="fld">
                      Chapter Narrative
                      <textarea
                        rows={5}
                        value={chapterForm.description}
                        onChange={(e) =>
                          setChapterForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                        required
                      />
                    </label>

                    <div>
                      <span className="text-xs font-semibold text-[var(--muted)] block mb-1.5">
                        Replace Chapter Photo
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleChapterImageChange}
                        className="text-xs w-full mb-2"
                      />
                      {chapterForm.image_preview && (
                        <img
                          src={getImageUrl(chapterForm.image_preview)}
                          alt="Chapter preview"
                          className="w-full h-24 object-cover rounded-lg border border-[var(--rule)]"
                        />
                      )}
                    </div>

                    <button type="submit" disabled={saving} className="btn accent sm w-full">
                      {saving ? 'Saving…' : 'Save Chapter Edits'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Sticky Bottom Action Bar */}
            <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between">
              <span className="text-xs text-[var(--muted)]">
                {isDirty ? 'Unsaved text edits' : 'In sync with storefront'}
              </span>
              <button
                type="button"
                className="btn accent sm"
                disabled={!isDirty || saving}
                onClick={handleSaveLanding}
              >
                {saving ? 'Publishing…' : 'Publish edits'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
