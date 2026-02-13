import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Check, Navigation, Image as ImageIcon, Sliders, Type } from 'lucide-react';
import { LocationData, MapSettings } from '../types';

interface MapPickerProps {
  onConfirm: (location: LocationData, settings: MapSettings) => void;
  onClose: () => void;
  initialLat?: number;
  initialLng?: number;
}

const MapPicker: React.FC<MapPickerProps> = ({ onConfirm, onClose, initialLat = 24.7136, initialLng = 46.6753 }) => {
  // Default to Riyadh
  const [position, setPosition] = useState({ lat: initialLat, lng: initialLng });
  const [zoom, setZoom] = useState(15); 
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [previewAddress, setPreviewAddress] = useState<string>('جاري تحديد الموقع...');
  
  // Customization State
  const [showSettings, setShowSettings] = useState(true);
  const [mapSize, setMapSize] = useState<'small' | 'medium' | 'large'>('large');
  const [mapOpacity, setMapOpacity] = useState(1);
  const [mapNote, setMapNote] = useState('');
  const [mapImage, setMapImage] = useState<string | undefined>(undefined);
  const [customName, setCustomName] = useState('');

  const mapRef = useRef<HTMLDivElement>(null);

  // --- Tile Calculations ---
  const lat2tile = (lat: number, zoom: number) => {
    return (
      ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * Math.pow(2, zoom)
    );
  };

  const lng2tile = (lon: number, zoom: number) => {
    return ((lon + 180) / 360) * Math.pow(2, zoom);
  };
  
  const tile2lat = (y: number, z: number) => {
      const n = Math.PI - 2 * Math.PI * y / Math.pow(2, z);
      return (180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))));
  };
  
  const tile2lng = (x: number, z: number) => {
      return (x / Math.pow(2, z) * 360 - 180);
  };
  // -------------------------

  const centerTileX = lng2tile(position.lng, zoom);
  const centerTileY = lat2tile(position.lat, zoom);

  useEffect(() => {
    // Debounce address fetching on position change
    const timer = setTimeout(() => {
        fetchAddress(position.lat, position.lng);
    }, 800);
    return () => clearTimeout(timer);
  }, [position]);

  const fetchAddress = (lat: number, lng: number) => {
      setLoadingAddress(true);
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`)
      .then(res => res.json())
      .then(data => {
        if(data && data.display_name) {
             const road = data.address.road || data.address.pedestrian || data.address.suburb || '';
             const house = data.address.house_number || '';
             if (road) {
                 setPreviewAddress(`${road} ${house ? `، مبنى ${house}` : ''}`);
             } else {
                 setPreviewAddress(data.display_name.split(',').slice(0, 2).join(','));
             }
        } else {
            setPreviewAddress("موقع محدد على الخريطة");
        }
      })
      .catch(() => {
         setPreviewAddress("موقع محدد");
      })
      .finally(() => setLoadingAddress(false));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setOffset({ x: dx, y: dy });
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const tilesMovedX = -offset.x / 256; 
    const tilesMovedY = -offset.y / 256;

    const newTileX = centerTileX + tilesMovedX;
    const newTileY = centerTileY + tilesMovedY;

    const newLat = tile2lat(newTileY, zoom);
    const newLng = tile2lng(newTileX, zoom);

    setPosition({ lat: newLat, lng: newLng });
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomIn = () => setZoom(z => Math.min(z + 1, 19));
  const handleZoomOut = () => setZoom(z => Math.max(z - 1, 4));

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, (err) => {
          console.error(err);
      }, {
          enableHighAccuracy: true, // High precision requested
          timeout: 5000,
          maximumAge: 0
      });
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setMapImage(ev.target.result as string);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleConfirm = () => {
    setLoadingAddress(true);
    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.lat}&lon=${position.lng}&accept-language=ar`)
      .then(res => res.json())
      .then(data => {
        const addr = data.address || {};
        
        const locationData: LocationData = {
          lat: position.lat,
          lng: position.lng,
          address: data.display_name || `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
          street: addr.road || addr.pedestrian || addr.suburb || 'شارع غير معروف',
          buildingNumber: addr.house_number || '',
          district: addr.city_district || addr.neighbourhood || '',
          city: addr.city || addr.town || addr.state || '',
          snapshotUrl: `https://static-maps.yandex.ru/1.x/?lang=ar-SA&ll=${position.lng},${position.lat}&z=${zoom}&l=map&size=600,300&pt=${position.lng},${position.lat},pm2rdm`,
          customName: customName
        };
        
        const settings: MapSettings = {
            size: mapSize,
            opacity: mapOpacity,
            note: mapNote,
            image: mapImage
        };

        onConfirm(locationData, settings);
      })
      .catch(() => {
          // Fallback
         const locationData: LocationData = {
            lat: position.lat,
            lng: position.lng,
            address: "موقع محدد",
            street: "موقع محدد",
            snapshotUrl: `https://static-maps.yandex.ru/1.x/?lang=en-US&ll=${position.lng},${position.lat}&z=${zoom}&l=map&size=600,300&pt=${position.lng},${position.lat},pm2rdm`,
            customName: customName
         };
         const settings: MapSettings = {
             size: mapSize,
             opacity: mapOpacity,
             note: mapNote,
             image: mapImage
         };
         onConfirm(locationData, settings);
      })
      .finally(() => setLoadingAddress(false));
  };

  // Render tiles logic
  const tiles = [];
  const viewWidth = 800;
  const viewHeight = 600;
  
  const startTileX = Math.floor(centerTileX - (viewWidth / 2 / 256));
  const startTileY = Math.floor(centerTileY - (viewHeight / 2 / 256));
  const endTileX = startTileX + Math.ceil(viewWidth / 256) + 1;
  const endTileY = startTileY + Math.ceil(viewHeight / 256) + 1;

  for (let x = startTileX; x <= endTileX; x++) {
    for (let y = startTileY; y <= endTileY; y++) {
      const posX = (x - centerTileX) * 256 + (viewWidth / 2) + offset.x;
      const posY = (y - centerTileY) * 256 + (viewHeight / 2) + offset.y;
      
      tiles.push(
        <img
          key={`${x}-${y}-${zoom}`}
          src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`}
          className="absolute select-none pointer-events-none grayscale-[20%]"
          style={{ 
            left: `${posX}px`, 
            top: `${posY}px`, 
            width: '256px', 
            height: '256px' 
          }}
          alt=""
        />
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[85vh] relative">
        
        {/* Map Column */}
        <div className="flex-grow relative bg-[#E5E7EB] overflow-hidden cursor-move touch-none h-full md:w-2/3">
          <div 
            ref={mapRef}
            className="absolute inset-0"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {tiles}
            
            {/* Center Pin Target - UPDATED POSITIONING */}
            <div className="absolute top-1/2 left-1/2 pointer-events-none z-20" style={{ transform: 'translate(-50%, -100%)' }}>
              <div className="relative flex flex-col items-center">
                  {/* Pin Tip is at bottom center of SVG */}
                  <MapPin size={52} className="text-red-600 fill-red-600 drop-shadow-lg" />
                  {/* Shadow point */}
                  <div className="w-2 h-2 bg-black/30 rounded-full absolute -bottom-1 blur-[2px]"></div>
              </div>
            </div>
            
            <div className="absolute top-1/2 left-0 right-0 h-px bg-blue-500/30 pointer-events-none"></div>
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-blue-500/30 pointer-events-none"></div>

            {/* Map Controls */}
            <div className="absolute bottom-6 left-6 flex flex-col gap-3 z-10">
              <button onClick={handleLocateMe} title="تحديد موقعي بدقة" className="bg-white p-3 rounded-xl shadow-lg hover:bg-blue-50 text-blue-600 transition-transform active:scale-95">
                <Navigation size={22} />
              </button>
              <div className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col">
                <button onClick={handleZoomIn} className="p-3 hover:bg-gray-100 border-b border-gray-100 font-bold text-lg">+</button>
                <button onClick={handleZoomOut} className="p-3 hover:bg-gray-100 font-bold text-lg">-</button>
              </div>
            </div>
          </div>
          
           {/* Top Header Overlay */}
          <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-start pointer-events-none">
             <div className="bg-white/90 backdrop-blur shadow-lg rounded-2xl px-4 py-2 pointer-events-auto max-w-[70%]">
                 <h3 className="font-bold text-gray-800 font-tajawal text-lg">تحديد الموقع</h3>
                 <p className="text-xs text-gray-500 truncate">{loadingAddress ? 'جاري التحميل...' : previewAddress}</p>
             </div>
             <button onClick={onClose} className="bg-white/90 backdrop-blur p-2 rounded-full shadow-lg text-gray-500 hover:text-red-500 transition-colors pointer-events-auto md:hidden">
                ✕
             </button>
        </div>
        </div>

        {/* Sidebar / Settings Column */}
        <div className="bg-white md:w-80 w-full flex flex-col border-r border-gray-100 shadow-xl z-20 h-1/2 md:h-full overflow-y-auto">
             <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                 <h3 className="font-bold font-tajawal flex items-center gap-2 text-gray-800"><Sliders size={18} /> تخصيص البطاقة</h3>
                 <button onClick={onClose} className="hidden md:block text-gray-400 hover:text-red-500"><Check size={20} className="rotate-45" /></button>
             </div>

             <div className="p-5 flex-grow space-y-6 font-tajawal">
                 
                 {/* Location Name */}
                 <div>
                     <label className="block text-sm font-bold text-gray-700 mb-2">اسم المكان (اختياري)</label>
                     <div className="relative">
                         <Type size={16} className="absolute top-3 right-3 text-gray-400" />
                         <input 
                             type="text"
                             value={customName}
                             onChange={(e) => setCustomName(e.target.value)}
                             placeholder="مثلاً: المنزل، العمل، حديقة..."
                             className="w-full p-2.5 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition-all"
                         />
                     </div>
                 </div>

                 {/* Size Selector */}
                 <div>
                     <label className="block text-sm font-bold text-gray-700 mb-2">حجم الخريطة</label>
                     <div className="flex bg-gray-100 p-1 rounded-xl">
                         {(['small', 'medium', 'large'] as const).map((s) => (
                             <button 
                                key={s}
                                onClick={() => setMapSize(s)}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${mapSize === s ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                             >
                                 {s === 'small' ? 'صغير' : s === 'medium' ? 'وسط' : 'كامل'}
                             </button>
                         ))}
                     </div>
                 </div>

                 {/* Opacity Selector */}
                 <div>
                     <label className="block text-sm font-bold text-gray-700 mb-2">شفافية البطاقة ({Math.round(mapOpacity * 100)}%)</label>
                     <input 
                        type="range" 
                        min="0.5" 
                        max="1" 
                        step="0.1" 
                        value={mapOpacity}
                        onChange={(e) => setMapOpacity(parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                     />
                 </div>

                 {/* Notes */}
                 <div>
                     <label className="block text-sm font-bold text-gray-700 mb-2">إضافة ملاحظات</label>
                     <textarea 
                        value={mapNote}
                        onChange={(e) => setMapNote(e.target.value)}
                        placeholder="أضف وصفاً لهذا المكان..."
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-all h-24 resize-none"
                     />
                 </div>

                 {/* Image Upload */}
                 <div>
                     <label className="block text-sm font-bold text-gray-700 mb-2">إضافة صورة للمكان</label>
                     <div className="relative">
                         {mapImage ? (
                             <div className="relative h-32 rounded-xl overflow-hidden group">
                                 <img src={mapImage} alt="Location" className="w-full h-full object-cover" />
                                 <button 
                                    onClick={() => setMapImage(undefined)}
                                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                 >
                                     <Check size={14} className="rotate-45" />
                                 </button>
                             </div>
                         ) : (
                             <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all text-gray-400">
                                 <ImageIcon size={24} className="mb-1" />
                                 <span className="text-xs">اضغط لرفع صورة</span>
                                 <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                             </label>
                         )}
                     </div>
                 </div>

             </div>

             <div className="p-4 border-t border-gray-100 bg-gray-50">
                <button 
                onClick={handleConfirm}
                disabled={loadingAddress}
                className="w-full bg-gray-900 text-white py-3 rounded-xl hover:bg-gray-800 transition-all flex items-center justify-center gap-2 font-bold shadow-lg shadow-gray-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                {loadingAddress ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                    <>
                        <Check size={18} />
                        تأكيد وإضافة
                    </>
                )}
                </button>
             </div>
        </div>
      </div>
    </div>
  );
};

export default MapPicker;