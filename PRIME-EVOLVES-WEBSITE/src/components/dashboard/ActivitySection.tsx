import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { AccountActivityItem } from '../../types/dashboard';

interface ActivitySectionProps {
  items: AccountActivityItem[];
  isLoading: boolean;
}

const ACTIVITY_TYPES = [
  'ALL',
  'Login',
  'Password Change',
  'Profile Update',
  'Email Verification',
  'Account Settings Update',
];

const PAGE_SIZE = 5;

export const ActivitySection: React.FC<ActivitySectionProps> = ({ items, isLoading }) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
      const matchesDate = !dateFilter || item.date === dateFilter;
      const matchesQuery =
        !q ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return matchesType && matchesDate && matchesQuery;
    });
  }, [items, query, typeFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="feature-card-surface space-y-4 rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
          RECENT ACTIVITY
        </h2>
        <span className="text-xs text-[#A996CC]">{filtered.length} records</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search activity..."
            aria-label="Search account activity"
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] py-2 pr-3 pl-9 text-xs text-white placeholder-[#8E7AB5] focus:border-[#B44CFF] focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by activity type"
          className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white focus:border-[#B44CFF] focus:outline-none"
        >
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'ALL' ? 'All Types' : t}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by date"
          className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white focus:border-[#B44CFF] focus:outline-none"
        />
      </div>

      {isLoading ? (
        <div className="h-32 animate-pulse rounded-xl bg-white/5" />
      ) : paginated.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-8 text-center text-xs text-[#A996CC]">
          No account activity records available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] tracking-wider text-[#A996CC] uppercase">
                <th className="py-2.5 pr-4">Activity Description</th>
                <th className="py-2.5 pr-4">Activity Type</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Time</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginated.map((row) => (
                <tr key={row.id} className="text-[#E6DCF8]">
                  <td className="py-3 pr-4 font-medium text-white">{row.description}</td>
                  <td className="py-3 pr-4">{row.type}</td>
                  <td className="py-3 pr-4">{row.date}</td>
                  <td className="py-3 pr-4">{row.time}</td>
                  <td className="py-3">
                    <span className="rounded-full border border-[#9B46FF]/40 bg-[#8B20FF]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D79EFF]">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-2 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 disabled:opacity-35"
          >
            Previous
          </button>
          <span className="text-[#A996CC]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 disabled:opacity-35"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
