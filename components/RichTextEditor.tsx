import React, { useRef, useEffect, useState } from 'react';
import { AlignRight, AlignCenter, AlignLeft, AlignJustify, Type, Palette, Highlighter, Image as ImageIcon, MapPin, List, ListOrdered, CheckSquare, Sun } from 'lucide-react';
import { FONTS, FONT_SIZES, COLORS, HIGHLIGHT_COLORS } from '../constants';

interface RichTextEditorProps {
  initialContent: string;
  onChange: (content: string) => void;
  onRequestMap?: () => void;
  placeholder?: string;
  externalInsertHtml?: string | null;
  onInsertHandled?: () => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ 
  initialContent, 
  onChange, 
  onRequestMap, 
  placeholder,
  externalInsertHtml,
  onInsertHandled
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isEmpty, setIsEmpty] = useState(!initialContent || initialContent === '<br>');
  const [insertOpacity, setInsertOpacity] = useState(1); // Default opacity for new items
  
  const [toolbarState, setToolbarState] = useState({
    ul: false,
    ol: false,
    align: 'right',
    fontFamily: "'Cairo', sans-serif",
    fontSize: '16px',
    color: '#000000',
    backgroundColor: 'transparent'
  });

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [showSizePicker, setShowSizePicker] = useState(false);

  // Initialize content
  useEffect(() => {
    if (editorRef.current && initialContent && !editorRef.current.innerHTML) {
      editorRef.current.innerHTML = initialContent;
      setIsEmpty(false);
    } else if (editorRef.current && initialContent !== editorRef.current.innerHTML) {
        editorRef.current.innerHTML = initialContent;
        setIsEmpty(!initialContent || initialContent === '<br>');
    }
  }, [initialContent]);

  // Handle External Insertions (like Map)
  useEffect(() => {
    if (externalInsertHtml && editorRef.current) {
        editorRef.current.focus();
        const success = document.execCommand('insertHTML', false, externalInsertHtml);
        if (!success) {
            editorRef.current.innerHTML += externalInsertHtml;
        }
        onChange(editorRef.current.innerHTML);
        setIsEmpty(false);
        if (onInsertHandled) onInsertHandled();
    }
  }, [externalInsertHtml]);

  const checkEmpty = () => {
      if (editorRef.current) {
          const html = editorRef.current.innerHTML;
          const isContentEmpty = !html || html === '<br>' || html.trim() === '';
          setIsEmpty(isContentEmpty);
      }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      updateToolbarState();
      checkEmpty();
    }
  };

  const updateToolbarState = () => {
    if (!document) return;
    setToolbarState({
      ul: document.queryCommandState('insertUnorderedList'),
      ol: document.queryCommandState('insertOrderedList'),
      align: document.queryCommandState('justifyCenter') ? 'center' : 
             document.queryCommandState('justifyLeft') ? 'left' : 
             document.queryCommandState('justifyFull') ? 'justify' : 'right',
      fontFamily: document.queryCommandValue('fontName') || "'Cairo', sans-serif",
      fontSize: document.queryCommandValue('fontSize') || '16px',
      color: document.queryCommandValue('foreColor') || '#000000',
      backgroundColor: document.queryCommandValue('hiliteColor') || 'transparent'
    });
  };

  const execCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    updateToolbarState();
    checkEmpty();
  };

  const insertImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        // Create a Resizable Box Structure using the CSS class defined in index.html
        // We use the current slider opacity value for the new box
        const boxHtml = `
          <div class="resizable-box" style="width: 300px; opacity: ${insertOpacity};">
             <img src="${e.target.result}" />
          </div><br/>
        `;
        execCmd('insertHTML', boxHtml);
        setIsEmpty(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const insertCheckbox = () => {
      // Automatic insertion of a checkbox list item
      const checkboxHtml = `<div style="margin: 4px 0;"><input type="checkbox" style="width: 16px; height: 16px; accent-color: #2563eb; cursor: pointer; vertical-align: middle; margin-left: 8px;" />&nbsp;</div>`;
      execCmd('insertHTML', checkboxHtml);
  };

  return (
    <div className="flex flex-col border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white relative">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border-b border-gray-200" dir="rtl">
        
        {/* Lists & Checkbox */}
        <button 
            onClick={() => execCmd('insertUnorderedList')}
            className={`p-2 rounded hover:bg-gray-200 transition-colors ${toolbarState.ul ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
            title="قائمة نقطية"
        >
          <List size={18} />
        </button>
        <button 
            onClick={() => execCmd('insertOrderedList')}
            className={`p-2 rounded hover:bg-gray-200 transition-colors ${toolbarState.ol ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
            title="قائمة مرقمة"
        >
          <ListOrdered size={18} />
        </button>
        <button 
            onClick={insertCheckbox}
            className="p-2 rounded hover:bg-gray-200 transition-colors text-gray-600"
            title="إدراج مربع اختيار"
        >
          <CheckSquare size={18} />
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Alignment */}
        <button onClick={() => execCmd('justifyRight')} className={`p-2 rounded hover:bg-gray-200 ${toolbarState.align === 'right' ? 'bg-blue-100' : ''}`}>
          <AlignRight size={18} />
        </button>
        <button onClick={() => execCmd('justifyCenter')} className={`p-2 rounded hover:bg-gray-200 ${toolbarState.align === 'center' ? 'bg-blue-100' : ''}`}>
          <AlignCenter size={18} />
        </button>
        <button onClick={() => execCmd('justifyLeft')} className={`p-2 rounded hover:bg-gray-200 ${toolbarState.align === 'left' ? 'bg-blue-100' : ''}`}>
          <AlignLeft size={18} />
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Font Family */}
        <div className="relative">
          <button 
            onClick={() => setShowFontPicker(!showFontPicker)}
            className="flex items-center gap-1 p-2 rounded hover:bg-gray-200 text-sm font-medium min-w-[80px] justify-between"
          >
            <span className="truncate max-w-[70px]">خط</span>
            <Type size={14} />
          </button>
          {showFontPicker && (
            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-20 w-40 max-h-60 overflow-y-auto">
              {FONTS.map((font) => (
                <button
                  key={font.name}
                  onClick={() => { execCmd('fontName', font.value); setShowFontPicker(false); }}
                  className="block w-full text-right px-4 py-2 hover:bg-gray-100 text-sm"
                  style={{ fontFamily: font.value }}
                >
                  {font.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Font Size */}
        <div className="relative">
          <button 
            onClick={() => setShowSizePicker(!showSizePicker)}
            className="flex items-center gap-1 p-2 rounded hover:bg-gray-200 text-sm font-medium"
          >
            <span>{toolbarState.fontSize}</span>
          </button>
           {showSizePicker && (
            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-20 w-24">
              {['1', '2', '3', '4', '5', '6', '7'].map((size, idx) => (
                 <button
                  key={size}
                  onClick={() => { execCmd('fontSize', size); setShowSizePicker(false); }}
                  className="block w-full text-center px-4 py-2 hover:bg-gray-100 text-sm"
                >
                  {FONT_SIZES[idx % FONT_SIZES.length]?.label || size}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Colors */}
        <div className="relative">
          <button 
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="p-2 rounded hover:bg-gray-200"
            title="لون النص"
          >
            <Palette size={18} style={{ color: toolbarState.color }} />
          </button>
          {showColorPicker && (
            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-20 p-2 grid grid-cols-5 gap-1 w-48">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => { execCmd('foreColor', c); setShowColorPicker(false); }}
                  className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button 
            onClick={() => setShowBgPicker(!showBgPicker)}
            className="p-2 rounded hover:bg-gray-200"
            title="لون التمييز"
          >
            <Highlighter size={18} style={{ color: toolbarState.backgroundColor !== 'transparent' ? toolbarState.backgroundColor : 'gray' }} />
          </button>
          {showBgPicker && (
            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-20 p-2 grid grid-cols-4 gap-1 w-32">
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => { execCmd('hiliteColor', c); setShowBgPicker(false); }}
                  className="w-6 h-6 rounded border border-gray-200 hover:scale-110 transition-transform relative"
                  style={{ backgroundColor: c }}
                >
                    {c === 'transparent' && <span className="absolute inset-0 flex items-center justify-center text-xs text-red-500">✕</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Opacity Control for Next Insert */}
        <div className="flex items-center gap-1 px-2" title="شفافية العنصر القادم">
            <Sun size={14} className="text-gray-400" />
            <input 
                type="range" 
                min="0.2" 
                max="1" 
                step="0.1"
                value={insertOpacity}
                onChange={(e) => setInsertOpacity(parseFloat(e.target.value))}
                className="w-16 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
        </div>

        {/* Image Upload */}
        <label className="p-2 rounded hover:bg-gray-200 cursor-pointer text-gray-600" title="إدراج صورة">
          <ImageIcon size={18} />
          <input 
            type="file" 
            className="hidden" 
            accept="image/*"
            onClick={(e) => {
                // Reset value to allow selecting same file again if needed
                (e.target as HTMLInputElement).value = '';
            }}
            onChange={(e) => {
              if (e.target.files?.[0]) {
                insertImage(e.target.files[0]);
              }
            }}
          />
        </label>

        {/* Insert Map Button */}
        {onRequestMap && (
            <button 
              onClick={onRequestMap}
              className="p-2 rounded hover:bg-gray-200 text-gray-600"
              title="إدراج موقع"
            >
              <MapPin size={18} />
            </button>
        )}

      </div>

      {/* Editor Area Wrapper */}
      <div className="relative flex-grow">
        <div 
            ref={editorRef}
            className="editor-content flex-grow p-4 min-h-[300px] text-lg leading-relaxed focus:outline-none overflow-y-auto h-full"
            contentEditable
            onInput={handleInput}
            onKeyUp={updateToolbarState}
            onMouseUp={updateToolbarState