import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, ShieldCheck, Star, X } from 'lucide-react';
import { Reveal } from '../common/Reveal';
import { ScrollCard } from '../common/ScrollCard';
import { SectionScrollStage } from '../common/SectionScrollStage';
import { reviewApi, type CommunityReview, type ReviewStats } from '../../services/reviewApi';

const EMPTY_STATS: ReviewStats = {
  totalApproved: 0,
  averageRating: 0,
  distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, percentage: 0 })),
};

const READ_MORE_THRESHOLD = 150;

function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const StarRow: React.FC<{ rating: number; sizeClass?: string }> = ({
  rating,
  sizeClass = 'h-4 w-4',
}) => {
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClass} ${
            star <= rounded
              ? 'fill-[#B44CFF] text-[#D79EFF]'
              : 'fill-transparent text-purple-300/30'
          }`}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      ))}
    </div>
  );
};

export const CommunityReviewsSection: React.FC = () => {
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [stats, setStats] = useState<ReviewStats>(EMPTY_STATS);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadInitial = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await reviewApi.getApprovedReviews(3, 0);
      setReviews(data.reviews);
      setStats(data.stats);
      setHasMore(data.hasMore);
    } catch {
      setReviews([]);
      setStats(EMPTY_STATS);
      setHasMore(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const data = await reviewApi.getApprovedReviews(3, reviews.length);
      setReviews((prev) => [...prev, ...data.reviews]);
      setStats(data.stats);
      setHasMore(data.hasMore);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load more reviews.');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openModal = () => {
    setFormError(null);
    setSubmitSuccess(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = displayName.trim();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (trimmedName.length < 2) {
      setFormError('Please enter your display name (at least 2 characters).');
      return;
    }
    if (rating < 1 || rating > 5) {
      setFormError('Please select a star rating from 1 to 5.');
      return;
    }
    if (trimmedContent.length < 10) {
      setFormError('Please write a review of at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await reviewApi.submitReview({
        displayName: trimmedName,
        rating,
        title: trimmedTitle || undefined,
        content: trimmedContent,
      });
      setSubmitSuccess(res.message);
      setDisplayName('');
      setRating(0);
      setHoverRating(0);
      setTitle('');
      setContent('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStars = hoverRating || rating;

  return (
    <section
      id="community-reviews"
      aria-label="Community Reviews"
      className="relative z-20 w-full py-4 sm:py-5"
    >
      <SectionScrollStage className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
        {/* Section divider: separates the closing section from the one above */}
        <div className="section-divider mb-6 sm:mb-8" aria-hidden="true" />

        {/* Introduction */}
        <Reveal once={false} scale blurReveal className="mb-4 text-center">
          <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-400">
            COMMUNITY REVIEWS
          </div>
          <h2 className="mb-1 text-2xl font-bold text-white sm:text-[28px]">
            Real People. Real Experiences.
          </h2>
          <p className="mx-auto max-w-2xl text-xs leading-snug text-gray-300 sm:text-[13px]">
            Discover what our community thinks about PRIME EVOLVES. Explore genuine experiences,
            share your feedback and help us build a better trading platform together.
          </p>
        </Reveal>

        {/* Overall Rating Dashboard (Left) + Share Your Experience Card (Right) */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-stretch lg:gap-4">
          {/* Overall Rating Dashboard */}
          <Reveal once={false} perspective3d direction="left" className="lg:col-span-7">
            <div
              className="flex h-full flex-col justify-center rounded-2xl p-3.5 sm:p-4"
              style={{
                background:
                  'linear-gradient(135deg, rgba(28, 12, 56, 0.78) 0%, rgba(16, 8, 36, 0.86) 55%, rgba(35, 13, 65, 0.8) 100%)',
                border: '1px solid rgba(155, 70, 255, 0.42)',
                boxShadow: '0 8px 28px rgba(0, 0, 0, 0.5), 0 0 18px rgba(139, 32, 255, 0.14)',
              }}
            >
              {stats.totalApproved > 0 ? (
                <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                  <div className="text-center sm:col-span-5 sm:text-left">
                    <div className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {stats.averageRating.toFixed(1)}{' '}
                      <span className="text-base font-semibold text-purple-300/80">/ 5.0</span>
                    </div>
                    <div className="mt-1 flex justify-center sm:justify-start">
                      <StarRow rating={stats.averageRating} sizeClass="h-4 w-4" />
                    </div>
                    <p className="mt-1 text-xs text-gray-300">
                      Based on{' '}
                      <span className="font-semibold text-white">{stats.totalApproved}</span>{' '}
                      approved {stats.totalApproved === 1 ? 'review' : 'reviews'}.
                    </p>
                  </div>

                  <div className="space-y-1 sm:col-span-7">
                    {stats.distribution.map((row) => (
                      <div key={row.stars} className="flex items-center gap-2 text-[11px]">
                        <span className="w-8 shrink-0 font-medium text-purple-200">
                          {row.stars} ★
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-purple-950/80">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8B20FF] to-[#D79EFF] transition-all duration-500"
                            style={{ width: `${row.percentage}%` }}
                          />
                        </div>
                        <span className="w-6 shrink-0 text-right text-gray-300">{row.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center sm:items-start sm:text-left">
                  <div className="mb-1 flex items-center gap-2">
                    <StarRow rating={0} sizeClass="h-4 w-4" />
                    <span className="text-sm font-semibold text-purple-200">No Ratings Yet</span>
                  </div>
                  <p className="text-xs leading-snug text-gray-300">
                    Ratings and distribution bars will appear automatically once approved community
                    reviews are published.
                  </p>
                </div>
              )}
            </div>
          </Reveal>

          {/* Share Your Experience Card */}
          <Reveal once={false} perspective3d direction="right" className="lg:col-span-5" delay={0.12}>
            <div
              className="flex h-full flex-col justify-between rounded-2xl p-3.5 sm:p-4"
              style={{
                background:
                  'linear-gradient(135deg, rgba(45, 16, 88, 0.72) 0%, rgba(18, 8, 40, 0.86) 100%)',
                border: '1px solid rgba(155, 70, 255, 0.5)',
                boxShadow: '0 8px 28px rgba(0, 0, 0, 0.5), 0 0 18px rgba(139, 32, 255, 0.16)',
              }}
            >
              <div>
                <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-purple-300">
                  SHARE YOUR EXPERIENCE
                </div>
                <p className="text-xs leading-snug text-gray-200 sm:text-[13px]">
                  Your feedback matters. Share your experience with PRIME EVOLVES and help others
                  understand our platform.
                </p>
              </div>

              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={openModal}
                  className="cta-premium inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_16px_rgba(139,32,255,0.45)] hover:bg-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D79EFF]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  WRITE A REVIEW
                </button>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Error state */}
        {loadError && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2 text-center text-xs text-rose-200">
            {loadError}
          </div>
        )}

        {/* Approved Community Review Cards */}
        {isLoading ? (
          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-purple-500/20 bg-purple-950/30"
              />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review, index) => {
                const isLong = review.content.length > READ_MORE_THRESHOLD;
                const isExpanded = Boolean(expandedIds[review.id]);
                const visibleText =
                  isLong && !isExpanded
                    ? `${review.content.slice(0, READ_MORE_THRESHOLD).trimEnd()}...`
                    : review.content;

                const col = index % 3;
                const fromX = col === 0 ? -160 : col === 2 ? 160 : 0;
                const fromRotateY = col === 0 ? 24 : col === 2 ? -24 : 0;

                return (
                  <ScrollCard
                    key={review.id}
                    index={index}
                    fromX={fromX}
                    fromY={75}
                    fromRotateY={fromRotateY}
                    fromRotateX={16}
                    fromScale={0.68}
                  >
                    <article
                      className="flex h-full flex-col justify-between rounded-2xl p-4"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(28, 12, 56, 0.74) 0%, rgba(16, 8, 36, 0.84) 55%, rgba(35, 13, 65, 0.76) 100%)',
                        border: '1px solid rgba(155, 70, 255, 0.38)',
                        boxShadow:
                          '0 8px 24px rgba(0, 0, 0, 0.45), 0 0 14px rgba(139, 32, 255, 0.12)',
                      }}
                    >
                      <div>
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-white sm:text-sm">
                                {review.display_name}
                              </span>
                              {review.is_verified && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                  Verified
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5">
                              <StarRow rating={review.rating} sizeClass="h-3.5 w-3.5" />
                            </div>
                          </div>

                          <time
                            dateTime={review.created_at}
                            className="shrink-0 text-[10px] text-purple-200/75"
                          >
                            {formatReviewDate(review.created_at)}
                          </time>
                        </div>

                        {review.title && (
                          <h3 className="mb-1 text-xs font-bold text-white sm:text-[13px]">
                            {review.title}
                          </h3>
                        )}

                        <p className="text-xs leading-snug text-gray-200">{visibleText}</p>

                        {isLong && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(review.id)}
                            className="mt-1.5 text-[11px] font-semibold text-purple-300 hover:text-purple-200"
                          >
                            {isExpanded ? 'Read Less' : 'Read More'}
                          </button>
                        )}
                      </div>
                    </article>
                  </ScrollCard>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => void handleLoadMore()}
                  disabled={isLoadingMore}
                  className="rounded-xl border border-purple-400/50 bg-purple-900/40 px-5 py-2 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-purple-800/60 disabled:opacity-50"
                >
                  {isLoadingMore ? 'Loading...' : 'Load More Reviews'}
                </button>
              </div>
            )}
          </>
        ) : null}
      </SectionScrollStage>

      {/* Write a Review Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="write-review-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            className="relative w-full max-w-lg rounded-2xl p-6 text-white shadow-2xl"
            style={{
              background:
                'linear-gradient(155deg, rgba(24, 10, 48, 0.98) 0%, rgba(10, 5, 22, 0.98) 100%)',
              border: '1px solid rgba(155, 70, 255, 0.55)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75), 0 0 36px rgba(139, 32, 255, 0.25)',
            }}
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close review form"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-400">
              SHARE YOUR EXPERIENCE
            </div>
            <h3 id="write-review-heading" className="mb-4 text-xl font-bold text-white">
              Write a Review
            </h3>

            {submitSuccess ? (
              <div className="space-y-4 py-3">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-sm text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                  <div>
                    <p className="font-semibold">Review Submitted</p>
                    <p className="mt-1 text-xs text-emerald-200/90">{submitSuccess}</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-semibold text-white hover:bg-purple-500"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
                {/* Field 01 - Name */}
                <div>
                  <label
                    htmlFor="review-display-name"
                    className="mb-1.5 block text-xs font-medium text-purple-200"
                  >
                    Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="review-display-name"
                    type="text"
                    required
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full rounded-xl border border-purple-500/35 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
                  />
                </div>

                {/* Field 02 - Rating */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-purple-200">
                    Rating <span className="text-rose-400">*</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        className="rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= activeStars
                              ? 'fill-[#B44CFF] text-[#E6C7FF]'
                              : 'fill-transparent text-purple-300/40'
                          }`}
                          strokeWidth={1.6}
                        />
                      </button>
                    ))}
                    {rating > 0 && (
                      <span className="ml-2 text-xs text-purple-200">{rating} / 5</span>
                    )}
                  </div>
                </div>

                {/* Field 03 - Review Title (Optional) */}
                <div>
                  <label
                    htmlFor="review-title"
                    className="mb-1.5 block text-xs font-medium text-purple-200"
                  >
                    Review Title <span className="text-gray-400">(optional)</span>
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    className="w-full rounded-xl border border-purple-500/35 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
                  />
                </div>

                {/* Field 04 - Your Review */}
                <div>
                  <label
                    htmlFor="review-content"
                    className="mb-1.5 block text-xs font-medium text-purple-200"
                  >
                    Your Review <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="review-content"
                    required
                    rows={4}
                    maxLength={2000}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Share your honest experience with PRIME EVOLVES..."
                    className="w-full resize-y rounded-xl border border-purple-500/35 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-rose-300">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_16px_rgba(139,32,255,0.45)] hover:bg-purple-500 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'SUBMIT REVIEW'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
