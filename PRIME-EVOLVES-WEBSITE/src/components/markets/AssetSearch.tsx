import React from 'react';
import { Search, X } from 'lucide-react';

interface AssetSearchProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
}

export const AssetSearch: React.FC<AssetSearchProps> = ({
  value,
  onChange,
  onKeyDown,
  placeholder = 'Search symbol, name, currency, company (e.g. BTC, Gold, Apple, Euro)...',
}) => {
  return (
    <div className="relative flex items-center">
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#B44CFF]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Search trading assets"
        className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-9 pl-9 text-xs text-white placeholder-[#9A89B8] transition-colors focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 rounded-md p-1 text-[#C9B8E8] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
