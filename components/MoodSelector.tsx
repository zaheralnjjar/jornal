import React from 'react';
import { MOODS } from '../constants';
import { MoodType } from '../types';

interface MoodSelectorProps {
  selectedMood: MoodType;
  onSelect: (mood: MoodType) => void;
}

const MoodSelector: React.FC<MoodSelectorProps> = ({ selectedMood, onSelect }) => {
  return (
    <div className="w-full py-6">
      <h2 className="text-center text-gray-600 font-medium mb-4 font-tajawal">كيف تشعر اليوم؟</h2>
      <div className="flex justify-center gap-3 sm:gap-6 px-4 overflow-x-auto pb-2 scrollbar-hide">
        {MOODS.map((m) => {
          const isSelected = selectedMood === m.id;
          return (
            <div key={m.id} className="flex flex-col items-center gap-2 group cursor-pointer" onClick={() => onSelect(m.id)}>
              <div 
                className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl transition-all duration-300 relative
                  ${isSelected ? `${m.color} text-white shadow-lg scale-110 rotate-3` : 'bg-white hover:bg-gray-50 text-gray-400 border border-gray-100'}
                `}
              >
                {m.icon}
                {isSelected && (
                   <span className="absolute -top-1 -right-1 flex h-3 w-3">
                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                     <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                   </span>
                )}
              </div>
              <span className={`text-xs font-bold font-cairo transition-colors ${isSelected ? 'text-gray-800' : 'text-gray-400 group-hover:text-gray-600'}`}>
                {m.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MoodSelector;