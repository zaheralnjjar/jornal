import React, { useState } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  isSameMonth, 
  addMonths, 
  subMonths 
} from 'date-fns';
import { ar } from 'date-fns/locale';
import { JournalEntry } from '../types';
import { MOODS } from '../constants';
import { ChevronRight, ChevronLeft, Download, FileText, File, CheckCircle2 } from 'lucide-react';
import JournalList from './JournalList';

interface CalendarViewProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ entries, onSelectEntry, onNewEntry }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [exportScope, setExportScope] = useState<'day' | 'all'>('day');

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  // Filter entries for selected date
  const selectedEntries = entries.filter(entry => 
    isSameDay(new Date(entry.date), selectedDate)
  );

  const getDayEntries = (date: Date) => {
    return entries.filter(entry => isSameDay(new Date(entry.date), date));
  };

  const getMoodColorForDay = (date: Date) => {
    const dayEntries = getDayEntries(date);
    if (dayEntries.length === 0) return null;
    // Get the mood color of the most recent entry for that day
    const latestEntry = dayEntries[0]; // Assuming entries are sorted desc
    const mood = MOODS.find(m => m.id === latestEntry.mood);
    return mood ? mood.color : 'bg-gray-400';
  };

  const exportToWord = () => {
    const entriesToExport = exportScope === 'day' ? selectedEntries : entries;
    
    if (entriesToExport.length === 0) {
        alert("لا توجد يوميات للتصدير");
        return;
    }

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export HTML to Word Document with JavaScript</title></head><body>";
    const footer = "</body></html>";
    let htmlContent = entriesToExport.map(entry => `
        <div style="margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 20px; direction: rtl;">
            <h1>${format(new Date(entry.date), 'EEEE, d MMMM yyyy', { locale: ar })}</h1>
            <h3>الحالة المزاجية: ${MOODS.find(m => m.id === entry.mood)?.label}</h3>
            <div>${entry.content}</div>
        </div>
    `).join('');
    
    const sourceHTML = header + htmlContent + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `yawmiyat_export_${exportScope}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const exportToPDF = () => {
    const element = document.getElementById(exportScope === 'day' ? 'entries-to-export' : 'hidden-all-entries');
    
    if (!element) {
        // If exporting all, we might need to render them first or alert user
        if (exportScope === 'all') {
            alert("خاصية تصدير الكل إلى PDF تتطلب عرض جميع اليوميات أولاً.");
            return;
        }
        return;
    }

    // @ts-ignore
    if (typeof html2pdf !== 'undefined') {
        const opt = {
          margin: 0.5,
          filename: `yawmiyat_export_${exportScope}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2 },
          jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        // @ts-ignore
        html2pdf().set(opt).from(element).save();
    } else {
        alert("PDF Library loading...");
    }
  };

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500">
      
      {/* Dashboard Header & Export */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-gray-800 font-amiri">لوحة التحكم والتقويم</h2>
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
            <select 
                value={exportScope} 
                onChange={(e) => setExportScope(e.target.value as 'day' | 'all')}
                className="bg-gray-50 border-none text-sm font-bold text-gray-700 rounded-lg p-2 focus:ring-0 cursor-pointer outline-none"
            >
                <option value="day">تصدير اليوم المحدد</option>
                <option value="all">تصدير كل اليوميات</option>
            </select>
            <div className="w-px h-6 bg-gray-300 mx-1"></div>
            <button onClick={exportToWord} className="flex items-center gap-1 text-blue-600 px-3 py-1 hover:bg-blue-50 rounded-lg transition-colors text-sm font-bold">
                <FileText size={16} /> Word
            </button>
            <button onClick={exportToPDF} className="flex items-center gap-1 text-red-600 px-3 py-1 hover:bg-red-50 rounded-lg transition-colors text-sm font-bold">
                <File size={16} /> PDF
            </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 mb-8">
        
        {/* Calendar Header */}
        <div className="flex justify-between items-center mb-6">
            <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-full"><ChevronRight /></button>
            <h3 className="text-xl font-bold font-tajawal text-gray-700">
                {format(currentDate, 'MMMM yyyy', { locale: ar })}
            </h3>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-full"><ChevronLeft /></button>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 mb-2 text-center text-gray-400 font-medium text-sm">
            {['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(day => (
                <div key={day}>{day}</div>
            ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2">
            {/* Padding for start of month - simplified for demo, date-fns handles getDay */}
            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
                <div key={`empty-${i}`} />
            ))}
            
            {daysInMonth.map((day) => {
                const isSelected = isSameDay(day, selectedDate);
                const moodColor = getMoodColorForDay(day);
                
                return (
                    <button
                        key={day.toString()}
                        onClick={() => setSelectedDate(day)}
                        className={`
                            h-14 rounded-xl flex flex-col items-center justify-center relative transition-all group
                            ${isSelected ? 'bg-gray-900 text-white shadow-lg scale-105' : 'hover:bg-gray-50 text-gray-700'}
                            ${isSameDay(day, new Date()) && !isSelected ? 'border border-blue-200 bg-blue-50' : ''}
                        `}
                    >
                        <span className="font-bold text-sm z-10">{format(day, 'd')}</span>
                        {moodColor && (
                            <span className={`w-2 h-2 rounded-full mt-1.5 ${moodColor} ring-1 ring-white/50 ${isSelected ? 'ring-white' : ''}`}></span>
                        )}
                    </button>
                );
            })}
        </div>
      </div>

      {/* Selected Day Entries */}
      <div id="entries-to-export">
          <div className="mb-4 flex items-center gap-2">
             <h3 className="text-xl font-bold text-gray-800 font-tajawal">
                مدخلات: {format(selectedDate, 'EEEE، d MMMM', { locale: ar })}
             </h3>
             <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs font-bold">{selectedEntries.length}</span>
          </div>

          <JournalList 
            entries={selectedEntries} 
            onSelectEntry={onSelectEntry} 
            onNewEntry={onNewEntry}
          />
      </div>

      {/* Hidden container for "Export All" PDF generation if needed - simplistic approach */}
       {exportScope === 'all' && (
         <div id="hidden-all-entries" className="hidden">
             {entries.map(entry => (
                 <div key={entry.id} className="mb-8 border-b pb-4">
                     <h1>{format(new Date(entry.date), 'EEEE, d MMMM yyyy', { locale: ar })}</h1>
                     <h3>Mood: {entry.mood}</h3>
                     <div dangerouslySetInnerHTML={{__html: entry.content}}></div>
                 </div>
             ))}
         </div>
       )}

    </div>
  );
};

export default CalendarView;