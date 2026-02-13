import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import MoodSelector from './components/MoodSelector';
import RichTextEditor from './components/RichTextEditor';
import MapPicker from './components/MapPicker';
import JournalList from './components/JournalList';
import CalendarView from './components/CalendarView';
import Auth from './components/Auth';
import { MoodType, LocationData, JournalEntry, MapSettings } from './types';
import { MapPin, Save, LayoutDashboard, List, Trash2, ChevronRight, ChevronLeft } from 'lucide-react';
import { MOODS } from './constants';
import { supabase, isSupabaseConfigured } from './lib/supabase';

const App: React.FC = () => {
  // Auth State
  const [session, setSession] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // App View State
  const [view, setView] = useState<'dashboard' | 'list' | 'editor'>('dashboard');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  
  // Editor State
  const [entryId, setEntryId] = useState<string | null>(null);
  const [currentMood, setCurrentMood] = useState<MoodType>('happy');
  const [content, setContent] = useState<string>('');
  
  // Environment State
  const [currentTemp, setCurrentTemp] = useState(25); // Default temp
  
  // Map State (Transient for insertion)
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [pendingMapInsert, setPendingMapInsert] = useState<string | null>(null);

  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize Auth
  useEffect(() => {
    if (isSupabaseConfigured()) {
        supabase.auth.getSession().then(({ data: { session } }: any) => {
            setSession(session);
            setIsAuthLoading(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
            setSession(session);
        });

        return () => subscription.unsubscribe();
    } else {
        setIsAuthLoading(false); // Skip auth if not configured
    }
  }, []);

  // Initialize Temperature & Location on Startup
  useEffect(() => {
      if ("geolocation" in navigator) {
          navigator.geolocation.getCurrentPosition(async (position) => {
              const { latitude, longitude } = position.coords;
              try {
                  // Use Open-Meteo API (Free, no key required) for real weather
                  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m`);
                  const data = await res.json();
                  if (data && data.current) {
                      setCurrentTemp(Math.round(data.current.temperature_2m));
                  }
              } catch (e) {
                  console.error("Error fetching weather:", e);
              }
          }, (error) => {
              console.warn("Geolocation permission denied or error:", error);
          });
      }
  }, []);

  // Hybrid Data Loading: LocalStorage (Offline) First, then Sync Cloud
  useEffect(() => {
    // Wait for auth to finish checking before loading data (if online)
    if (isSupabaseConfigured() && isAuthLoading) return;

    const loadEntries = async () => {
        setIsLoading(true);
        
        // 1. Load from LocalStorage immediately (Offline support)
        const saved = localStorage.getItem('journal_entries');
        if (saved) {
            try {
                const parsedLocal = JSON.parse(saved).map((e: any) => ({
                    ...e, 
                    date: new Date(e.date)
                }));
                setEntries(parsedLocal);
                setIsLoading(false); // UI is ready
            } catch (e) {
                console.error("Local storage parse error", e);
            }
        } else {
             setIsLoading(false);
        }

        // 2. Try Supabase Sync in background (Only if connected AND logged in)
        if (isSupabaseConfigured() && session?.user) {
            const { data, error } = await supabase
                .from('entries')
                .select('*')
                .eq('user_id', session.user.id) // IMPORTANT: Multi-tenant filtering
                .order('date', { ascending: false });

            if (!error && data) {
                const parsedCloud = data.map((d: any) => ({
                    ...d,
                    date: new Date(d.date),
                    location: typeof d.location === 'string' ? JSON.parse(d.location) : d.location
                }));
                
                // Update state and local storage
                setEntries(parsedCloud);
                localStorage.setItem('journal_entries', JSON.stringify(parsedCloud));
            }
        }
    };

    loadEntries();
  }, [session, isAuthLoading]);

  // Save Data (Hybrid: Local + Cloud)
  const persistEntry = async (entry: JournalEntry) => {
      // 1. Update Local State & Storage immediately
      let newEntries = [...entries];
      const index = newEntries.findIndex(e => e.id === entry.id);
      if (index >= 0) {
          newEntries[index] = entry;
      } else {
          newEntries = [entry, ...newEntries];
      }
      // Sort by date desc
      newEntries.sort((a, b) => b.date.getTime() - a.date.getTime());

      setEntries(newEntries);
      localStorage.setItem('journal_entries', JSON.stringify(newEntries));

      // 2. Try Push to Supabase (if connected & logged in)
      if (isSupabaseConfigured() && session?.user) {
          const { error } = await supabase.from('entries').upsert({
              id: entry.id,
              user_id: session.user.id, // Associate with user
              date: entry.date,
              mood: entry.mood,
              content: entry.content,
              temperature: entry.temperature,
              location: entry.location // Optional column in DB
          });
          if (error) console.error("Supabase Save Error:", error);
      }
  };

  const deleteEntry = async (id: string) => {
      if (!window.confirm("هل أنت متأكد من حذف هذه التدوينة؟")) return;

      const newEntries = entries.filter(e => e.id !== id);
      setEntries(newEntries);
      localStorage.setItem('journal_entries', JSON.stringify(newEntries));

      if (isSupabaseConfigured() && session?.user) {
          await supabase.from('entries').delete().eq('id', id).eq('user_id', session.user.id);
      }
      
      setView('dashboard');
      resetEditor();
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
      setEntries([]); // Clear current view
      localStorage.removeItem('journal_entries'); // Optional: Clear local cache on logout for security
  };

  // Derive theme color from mood
  const activeMood = MOODS.find(m => m.id === currentMood) || MOODS[1];
  
  const handleSave = () => {
    if (!content.trim()) return;

    // Use existing temperature if editing, or current temp if new
    const entryTemp = entryId 
        ? (entries.find(e => e.id === entryId)?.temperature || currentTemp)
        : currentTemp;
    
    // Existing Date or New Date
    const entryDate = entryId ? (entries.find(e => e.id === entryId)?.date || new Date()) : new Date();

    const newEntry: JournalEntry = {
        id: entryId || Date.now().toString(),
        date: entryDate, 
        mood: currentMood,
        content: content,
        location: undefined, 
        temperature: entryTemp,
        images: [],
        tags: []
    };

    persistEntry(newEntry);

    setIsSaved(true);
    setTimeout(() => {
        setIsSaved(false);
    }, 1000);
  };

  const handleCreateNew = () => {
      resetEditor();
      // Keep current temp for new entry
      setView('editor');
  };

  const handleEditEntry = (entry: JournalEntry) => {
      setEntryId(entry.id);
      setCurrentMood(entry.mood);
      setContent(entry.content);
      setView('editor');
  };

  const resetEditor = () => {
      setEntryId(null);
      setCurrentMood('happy');
      setContent('');
  };

  // Navigation Logic
  const getCurrentIndex = () => entries.findIndex(e => e.id === entryId);
  
  const navigateEntry = (direction: 'next' | 'prev') => {
      const idx = getCurrentIndex();
      if (idx === -1) return;

      const newIdx = direction === 'next' ? idx - 1 : idx + 1; // Descending sort
      if (newIdx >= 0 && newIdx < entries.length) {
          handleEditEntry(entries[newIdx]);
      }
  };

  const handleMapConfirm = (loc: LocationData, settings: MapSettings) => {
      // Logic for size width
      const widthMap = {
          small: '300px',
          medium: '500px',
          large: '100%'
      };
      
      const width = widthMap[settings.size];
      
      // We use 'resizable-box' class defined in global CSS for the box behavior
      const mapHtml = `
        <div class="resizable-box" style="width: ${width}; background: rgba(255, 255, 255, ${settings.opacity}); opacity: ${settings.opacity};">
            <div style="position: relative;">
                <img src="${loc.snapshotUrl}" style="width: 100%; height: auto; display: block;" />
            </div>
            
            <div style="padding: 12px; display: flex; gap: 8px; align-items: flex-start;">
                 <div style="background: #eff6ff; padding: 6px; border-radius: 8px; color: #2563eb; font-size: 16px;">📍</div>
                 <div style="flex-grow: 1;">
                     <h4 style="font-weight: bold; margin: 0; font-family: 'Tajawal', sans-serif; font-size: 14px;">
                        ${loc.customName ? `${loc.customName}` : (loc.street || 'عنوان محدد')}
                     </h4>
                     <div style="font-size: 11px; color: #6b7280; font-family: 'Tajawal', sans-serif;">
                         ${loc.city || loc.address}
                     </div>
                 </div>
            </div>
            ${settings.note ? `<div style="padding: 0 12px 12px; font-size: 12px; color: #555;">📝 ${settings.note}</div>` : ''}
        </div><br/>
      `;
      
      setPendingMapInsert(mapHtml);
      setShowMapPicker(false);
  };

  // Render Logic
  if (isAuthLoading) {
      return <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900"></div></div>;
  }

  // If Supabase is configured BUT no user session -> Show Auth
  if (isSupabaseConfigured() && !session) {
      return <Auth />;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-gray-800 font-cairo dir-rtl">
      <Header 
        currentTemp={currentTemp} 
        onLogout={session ? handleLogout : undefined} 
      />

      <main className="max-w-3xl mx-auto px-4 pb-20 pt-6">
        
        {/* Navigation Tabs (Only visible when not in editor for clean look, or always) */}
        {view !== 'editor' && (
            <div className="flex gap-4 mb-6 border-b border-gray-200 pb-2">
                <button 
                    onClick={() => setView('dashboard')}
                    className={`flex items-center gap-2 pb-2 transition-colors ${view === 'dashboard' ? 'border-b-2 border-gray-900 font-bold' : 'text-gray-500'}`}
                >
                    <LayoutDashboard size={18} /> لوحة التحكم
                </button>
                <button 
                    onClick={() => setView('list')}
                    className={`flex items-center gap-2 pb-2 transition-colors ${view === 'list' ? 'border-b-2 border-gray-900 font-bold' : 'text-gray-500'}`}
                >
                    <List size={18} /> القائمة
                </button>
            </div>
        )}

        {/* Back Button in Editor */}
        {view === 'editor' && (
            <div className="flex justify-between items-center mb-4">
                <button 
                    onClick={() => setView('dashboard')} 
                    className="flex items-center text-gray-500 hover:text-gray-900 transition-colors font-medium font-tajawal"
                >
                    <ChevronRight size={20} />
                    عودة
                </button>
                {entryId && (
                    <button 
                        onClick={() => deleteEntry(entryId)}
                        className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                    >
                        <Trash2 size={16} />
                        حذف
                    </button>
                )}
            </div>
        )}

        {isLoading && entries.length === 0 ? (
            <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900"></div></div>
        ) : (
            <>
                {view === 'dashboard' && (
                    <CalendarView 
                        entries={entries}
                        onSelectEntry={handleEditEntry}
                        onNewEntry={handleCreateNew}
                    />
                )}

                {view === 'list' && (
                    <JournalList 
                        entries={entries} 
                        onSelectEntry={handleEditEntry} 
                        onNewEntry={handleCreateNew}
                    />
                )}

                {view === 'editor' && (
                    <div className="animate-in slide-in-from-bottom-8 duration-500">
                        {/* Entry Navigation */}
                        {entryId && (
                            <div className="flex justify-between items-center mb-4 px-2">
                                <button 
                                    onClick={() => navigateEntry('next')}
                                    disabled={getCurrentIndex() <= 0}
                                    className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-500 transition-colors"
                                >
                                    <ChevronRight size={16} /> التالي
                                </button>
                                <span className="text-xs text-gray-300">
                                    {getCurrentIndex() + 1} / {entries.length}
                                </span>
                                <button 
                                    onClick={() => navigateEntry('prev')}
                                    disabled={getCurrentIndex() >= entries.length - 1}
                                    className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-500 transition-colors"
                                >
                                    السابق <ChevronLeft size={16} />
                                </button>
                            </div>
                        )}

                        {/* Mood Section */}
                        <div className="mb-6">
                            <MoodSelector selectedMood={currentMood} onSelect={setCurrentMood} />
                        </div>

                        {/* Editor Container */}
                        <div className={`bg-white rounded-3xl shadow-xl shadow-gray-100/50 border border-white overflow-hidden transition-all duration-500 relative`}>
                        
                            {/* Toolbar / Header of Card */}
                            <div className={`px-6 py-4 border-b border-gray-50 flex flex-wrap gap-3 items-center justify-between ${activeMood.color.replace('bg-', 'bg-opacity-5 bg-')}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`px-3 py-1 rounded-full text-sm font-bold flex items-center gap-2 ${activeMood.color} text-white shadow-sm`}>
                                        {activeMood.icon} {activeMood.label}
                                    </div>
                                    <div className="text-xs text-gray-500 bg-white/50 px-2 py-1 rounded-full flex items-center gap-1">
                                        <MapPin size={10} />
                                        {currentTemp}°C
                                    </div>
                                </div>
                            </div>

                            {/* Main Editor */}
                            <div className="p-2">
                                <RichTextEditor 
                                    initialContent={content} 
                                    placeholder="اكتب يومياتك هنا... يمكنك إضافة صور ومواقع!"
                                    onChange={setContent}
                                    onRequestMap={() => setShowMapPicker(true)}
                                    externalInsertHtml={pendingMapInsert}
                                    onInsertHandled={() => setPendingMapInsert(null)}
                                />
                            </div>

                            {/* Footer / Actions */}
                            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                                <span className="text-xs text-gray-400 font-tajawal hidden sm:block">
                                    {entryId ? 'جاري تعديل التدوينة...' : 'تدوينة جديدة'}
                                </span>
                                <button 
                                    onClick={handleSave}
                                    disabled={!content.trim()}
                                    className={`
                                        w-full sm:w-auto px-8 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all shadow-lg shadow-gray-200 active:scale-95
                                        ${isSaved ? 'bg-green-500' : 'bg-gray-900 hover:bg-gray-800'}
                                        disabled:opacity-50 disabled:cursor-not-allowed
                                    `}
                                >
                                    {isSaved ? <span className="flex items-center gap-1">تم الحفظ <Save size={18}/></span> : <span>حفظ اليوميات</span>}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </>
        )}

      </main>

      {/* Modals */}
      {showMapPicker && (
        <MapPicker 
          onConfirm={handleMapConfirm}
          onClose={() => setShowMapPicker(false)}
        />
      )}

    </div>
  );
};

export default App;