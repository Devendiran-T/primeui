import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, MessageSquareQuote, Star, X } from 'lucide-react';
import { PrimeLogo } from '../../components/common/PrimeLogo';
import { adminApi } from '../../services/adminApi';
import {
  reviewApi,
  type CommunityReview,
  type ReviewStatus,
} from '../../services/reviewApi';

const STATUS_TABS: Array<{ id: ReviewStatus | 'ALL'; label: string }> = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'ALL', label: 'All' },
];

export const AdminReviewsPage: React.FC = () => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'ALL'>('PENDING');
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [counts, setCounts] = useState<Record<ReviewStatus | 'ALL', number>>({
    ALL: 0,
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await adminApi.me();
      const res = await reviewApi.adminListReviews(statusFilter);
      setReviews(res.reviews);
      setCounts(res.counts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load reviews.';
      if (msg.toLowerCase().includes('authentication') || msg.toLowerCase().includes('session')) {
        navigate('/control-center/login');
        return;
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [navigate, statusFilter]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleModerate = async (id: string, action: 'approve' | 'reject') => {
    setBusyId(id);
    setError(null);
    try {
      if (action === 'approve') {
        await reviewApi.adminApproveReview(id);
      } else {
        await reviewApi.adminRejectReview(id);
      }
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#03020A] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <PrimeLogo size={32} />
            <div>
              <p className="font-display text-xs font-bold tracking-widest text-purple-300 uppercase">
                CONTROL CENTER
              </p>
              <h1 className="flex items-center gap-2 text-xl font-bold text-white">
                <MessageSquareQuote className="h-5 w-5 text-[#B44CFF]" />
                Community Reviews Moderation
              </h1>
            </div>
          </div>

          <Link
            to="/control-center/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/35 bg-purple-900/30 px-3.5 py-2 text-xs font-semibold text-purple-100 hover:bg-purple-800/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </header>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                statusFilter === t.id
                  ? 'border border-[#B44CFF] bg-[#8B20FF]/30 text-white'
                  : 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              {t.label} ({counts[t.id]})
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-purple-950/30" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/25 bg-[#0C0618] p-8 text-center text-sm text-gray-300">
            No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} reviews found.
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-purple-500/30 bg-[#0C0618] p-5 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-bold text-white">{rev.display_name}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs text-[#D79EFF]">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= rev.rating ? 'fill-[#B44CFF] text-[#D79EFF]' : 'text-gray-600'
                          }`}
                        />
                      ))}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        rev.status === 'APPROVED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : rev.status === 'REJECTED'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {rev.status}
                    </span>
                    {rev.is_verified && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                        Verified User
                      </span>
                    )}
                    <span className="text-[11px] text-gray-400">
                      {new Date(rev.created_at).toLocaleString()}
                    </span>
                  </div>

                  {rev.title && <h3 className="text-sm font-semibold text-purple-100">{rev.title}</h3>}
                  <p className="text-xs leading-relaxed text-gray-300 sm:text-sm">{rev.content}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {rev.status !== 'APPROVED' && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => void handleModerate(rev.id, 'approve')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {rev.status !== 'REJECTED' && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => void handleModerate(rev.id, 'reject')}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600/85 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
