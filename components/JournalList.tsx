import React from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { JournalEntry } from '../types';
import { MOODS } from '../constants';
import { MapPin, Calendar, ChevronLeft, Plus, CloudSun } from 'lucide-react';

interface JournalListProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
}

const JournalList: React.FC<JournalListProps> = ({ entries, onSelectEntry, onNewEntry }) => {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mb-6">
          <Calendar size={40} className="text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2 font-tajawal">لا توجد يوميات بعد</h2>
        <p className="text-gray-500 mb-8 max-w-xs mx-auto font-tajawal">ابدأ بتدوين أفكارك ومشاعرهك اليومية. نحن هنا لنستمع إليك.</p>
        <button 
          onClick={onNewEntry}
          className="bg-gray-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 active:scale-95 flex items-center gap-2"
        >
          <Plus size={20} />
          <span>تدوين جديد</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-2xl font-bold text-gray-800 font-amiri">يومياتي السابقة</h2>
        <button 
          onClick={onNewEntry}
          className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition-all shadow-md active:scale-95 flex items-center gap-2"
        >
          <Plus size={16} />
          <span>جديد</span>
        </button>
      </div>

      <div className="grid gap-4">
        {entries.map((entry) => {
          const mood = MOODS.find(m => m.id === entry.mood) || MOODS[0];
          
          // Create a snippet from HTML content
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = entry.content;
          const textContent = tempDiv.textContent || tempDiv.innerText || '';
          const snippet = textContent.slice(0, 100) + (textContent.length > 100 ? '...' : '');

          return (
            <div 
              key={entry.id}
              onClick={() => onSelectEntry(entry)}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-100 transition-all cursor-pointer group relative overflow-hidden"
            >
              {/* Decorative side bar */}
              <div className={`absolute right-0 top-0 bottom-0 w-1.5 ${mood.color}`}></div>

              <div className="flex justify-between items-start mb-3 mr-2">
                <div className="flex flex-col">
                   <div className="flex items-center gap-3 text-gray-400 text-sm mb-1 font-tajawal">
                      <div className="flex items-center gap-1">
                          <Calendar size={14} />
                          <span>{format(new Date(entry.date), 'EEEE، d MMMM yyyy', { locale: ar })}</span>
                      </div>
                      {entry.temperature && (
                        <div className="flex items-center gap-1 text-orange-400">
                            <CloudSun size={14} />
                            <span>{entry.temperature}°C</span>
                        </div>
                      )}
                   </div>
                   {entry.location && (
                     <div className="flex items-center gap-1 text-xs text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full w-fit mt-1">
                        <MapPin size={10} />
                        <span className="max-w-[200px] truncate">{entry.location.street || entry.location.city || entry.location.address}</span>
                     </div>
                   )}
                </div>
                <div className={`text-2xl p-2 rounded-full bg-gray-50 group-hover:bg-white group-hover:shadow-sm transition-all`}>
                  {mood.icon}
                </div>
              </div>

              <div className="mr-2">
                <p className="text-gray-600 leading-relaxed text-sm font-tajawal line-clamp-2">
                  {snippet || <span className="text-gray-400 italic">لا يوجد نص...</span>}
                </p>
              </div>

              <div className="mt-4 flex justify-end">
                 <span className="text-blue-500 text-sm font-bold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 duration-300">
                    قراءة المزيد <ChevronLeft size={16} />
                 </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default JournalList;