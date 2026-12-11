import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Filter, LayoutGrid, List, RotateCcw, Search, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { engagementService, skillService, userService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { DAYS_OF_WEEK, EXPERIENCE_LEVELS, TIME_SLOTS } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Select } from '../../components/common/FormControls';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState, Pagination } from '../../components/common/States';
import { MentorCard } from '../../components/mentors/MentorCard';

export const ExploreMentorsPage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [proficiency, setProficiency] = useState(searchParams.get('proficiency') || '');
  const [availabilityDay, setAvailabilityDay] = useState(searchParams.get('day') || '');
  const [availabilitySlot, setAvailabilitySlot] = useState(searchParams.get('slot') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [savingMentorId, setSavingMentorId] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    const next = {};
    if (debouncedSearch) next.search = debouncedSearch;
    if (category) next.category = category;
    if (proficiency) next.proficiency = proficiency;
    if (availabilityDay) next.day = availabilityDay;
    if (availabilitySlot) next.slot = availabilitySlot;
    if (minRating) next.minRating = minRating;
    if (sort !== 'relevance') next.sort = sort;
    if (page > 1) next.page = String(page);
    setSearchParams(next, { replace: true });
  }, [
    debouncedSearch,
    category,
    proficiency,
    availabilityDay,
    availabilitySlot,
    minRating,
    sort,
    page,
    setSearchParams,
  ]);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
    staleTime: 60000,
  });

  const { data: catalogData } = useQuery({
    queryKey: ['skill-suggestions'],
    queryFn: () => skillService.getSkills({ grouped: 'true' }),
    staleTime: 60000,
  });

  const queryParams = useMemo(
    () => ({
      mode: 'mentor',
      search: debouncedSearch,
      category,
      proficiency,
      availabilityDay,
      availabilitySlot,
      minRating: minRating || 0,
      sort,
      page,
      limit: 9,
    }),
    [debouncedSearch, category, proficiency, availabilityDay, availabilitySlot, minRating, sort, page]
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mentors', queryParams],
    queryFn: () => userService.getUsers(queryParams),
  });

  const { data: savedData } = useQuery({
    queryKey: ['saved-mentors'],
    queryFn: engagementService.getSavedMentors,
    enabled: isAuthenticated && !isAdmin,
  });

  const savedIds = useMemo(
    () => new Set((savedData?.mentors || []).map((m) => m._id)),
    [savedData]
  );

  const saveMutation = useMutation({
    mutationFn: ({ mentorId, isSaved }) =>
      isSaved
        ? engagementService.removeSavedMentor(mentorId)
        : engagementService.saveMentor(mentorId),
    onMutate: ({ mentorId }) => setSavingMentorId(mentorId),
    onSuccess: (_res, { isSaved }) => {
      queryClient.invalidateQueries({ queryKey: ['saved-mentors'] });
      toast.success(isSaved ? 'Removed from saved mentors.' : 'Mentor saved to bookmarks!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setSavingMentorId(null),
  });

  const handleToggleSave = useCallback(
    (mentorId, isSaved) => {
      if (!isAuthenticated) {
        toast.info('Please log in to bookmark mentors.');
        return;
      }
      saveMutation.mutate({ mentorId, isSaved });
    },
    [isAuthenticated, saveMutation, toast]
  );

  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return [];
    return (catalogData?.skills || [])
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 5);
  }, [catalogData, searchInput]);

  const clearFilters = () => {
    setSearchInput('');
    setCategory('');
    setProficiency('');
    setAvailabilityDay('');
    setAvailabilitySlot('');
    setMinRating('');
    setSort('relevance');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchInput || category || proficiency || availabilityDay || availabilitySlot || minRating
  );

  const mentors = data?.users || [];
  const pagination = data?.pagination || {};

  return (
    <div className={isAuthenticated ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'}>
      <PageHeroBanner
        livePulse
        image="/images/mentors-community.jpg"
        imageAlt="Practitioners discussing software architecture together"
        eyebrow="Mentor Directory"
        title="Explore Practicing Mentors"
        subtitle="Filter by skill track, proficiency level, weekly slots, and verified peer reviews."
        avatars={[
          { src: '/avatars/marcus-chen.jpg', alt: 'Marcus Chen' },
          { src: '/avatars/priya-nair.jpg', alt: 'Priya Nair' },
          { src: '/avatars/sofia-alvarez.jpg', alt: 'Sofia Alvarez' },
          { src: '/avatars/daniel-kim.jpg', alt: 'Daniel Kim' },
        ]}
        avatarNote={`${pagination.total ?? mentors.length} mentors available`}
        rightContent={
          <div className="inline-flex rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`rounded-xl px-3 py-1.5 cursor-pointer transition-all inline-flex items-center gap-1.5 text-xs font-semibold ${
                viewMode === 'grid'
                  ? 'bg-white text-[#1C3593] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`rounded-xl px-3 py-1.5 cursor-pointer transition-all inline-flex items-center gap-1.5 text-xs font-semibold ${
                viewMode === 'list'
                  ? 'bg-white text-[#1C3593] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        }
        className="mb-6"
      />

      {/* Filter Toolbar */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search with suggestions */}
          <div className="relative md:col-span-4">
            <label
              htmlFor="mentor-search-input"
              className="mb-1.5 block text-sm font-medium text-[#172033] dark:text-slate-200"
            >
              Search by name or skill
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="mentor-search-input"
                type="text"
                value={searchInput}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="React, Python, Figma, Marcus..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-sm text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-20 mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {suggestions.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    onMouseDown={() => {
                      setSearchInput(s.name);
                      setShowSuggestions(false);
                      setPage(1);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[#F8F9FC] dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="font-medium text-[#172033] dark:text-slate-200">
                      {s.name}
                    </span>
                    <span className="text-xs text-[#64748B] tabular-nums">{s.mentorCount} mentors</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <Select
              label="Category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {(categoriesData?.categories || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              label="Proficiency"
              value={proficiency}
              onChange={(e) => {
                setProficiency(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any Level</option>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              label="Availability Day"
              value={availabilityDay}
              onChange={(e) => {
                setAvailabilityDay(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any Day</option>
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              label="Min Rating"
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any Rating</option>
              <option value="4">4.0+ Stars</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="5">5.0 Stars</option>
            </Select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
              <Filter className="h-3.5 w-3.5" />
              <span>
                {pagination.total ?? mentors.length} mentor{(pagination.total ?? mentors.length) === 1 ? '' : 's'} found
              </span>
            </div>

            <select
              value={availabilitySlot}
              onChange={(e) => {
                setAvailabilitySlot(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by time slot"
              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs text-[#172033] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <option value="">Any Time Slot</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="mentor-sort" className="text-xs text-[#64748B]">
              Sort by:
            </label>
            <select
              id="mentor-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172033] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="relevance">Relevance</option>
              <option value="rating">Highest Rated</option>
              <option value="experience">Most Experienced</option>
              <option value="newest">Newest Members</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <CardSkeleton count={6} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Users}
          illustration="default"
          title="No mentors match your filters"
          description="Try broadening your skill search, clearing day constraints, or exploring our full skill directory."
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div
            className={
              viewMode === 'grid'
                ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
                : 'flex flex-col gap-4'
            }
          >
            {mentors.map((mentor, idx) => (
              <RevealOnScroll key={mentor._id} delay={Math.min(idx * 45, 240)}>
                <MentorCard
                  mentor={mentor}
                  viewMode={viewMode}
                  isSaved={savedIds.has(mentor._id)}
                  saving={savingMentorId === mentor._id}
                  onToggleSave={isAdmin ? undefined : handleToggleSave}
                />
              </RevealOnScroll>
            ))}
          </div>

          <Pagination
            page={pagination.page || 1}
            totalPages={pagination.totalPages || 1}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
};
