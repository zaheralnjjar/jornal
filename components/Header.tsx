import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CloudSun, Camera, LogOut } from 'lucide-react';

interface HeaderProps {
  currentTemp: number;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentTemp, onLogout }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 transition-all duration-300">
      <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex flex-col">
            <h1 className="text-xl font-bold text-gray-800 font-amiri leading-none">
                {format(time, 'EEEE، d MMMM yyyy', { locale: ar })}
            </h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 font-tajawal">
                <span className="flex items-center gap-1">
                    <CloudSun size={14} className="text-orange-400" />
                    {currentTemp}°C غائم
                </span>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <span className="font-mono" dir="ltr">{format(time, 'hh:mm a', { locale: ar })}</span>
            </div>
        </div>
        
        <div className="flex items-center gap-2">
            <button className="p-2.5 bg-gray-900 text-white rounded-full hover:bg-gray-700 transition-transform active:scale-95 shadow-lg shadow-gray-200">
                <Camera size={20} />
            </button>
            {onLogout && (
                <button 
                    onClick={onLogout}
                    className="p-2.5 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors"
                    title="تسجيل الخروج"
                >
                    <LogOut size={20} />
                </button>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;