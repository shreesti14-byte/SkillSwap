import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Globe,
  Linkedin,
  MapPin,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { MODE_LABELS } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { LevelBadge } from '../common/LevelBadge';

const normalizeUrl = (url) => {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
};

export const MentorHeroHeader = ({
  profile,
  isOwnProfile,
  isAuthenticated,
  isAdmin = false,
  isMentorMode,
  canRequestMentorship,
  activeMentorship = null,
  pendingRequest = null,
  isSaved,
  savePending,
  onToggleSave,
  onOpenMentorshipRequest,
  onOpenExchangeRequest,
  onOpenChat,
  chatPending = false,
  onShareProfile,
  onOpenReport,
}) => {
  const designation =
    profile.designation ||
    profile.headline ||
    profile.professionOrEducation ||
    (isMentorMode ? 'Community Mentor' : 'Community Learner');
  const company = profile.company || '';
  const location = profile.location || (profile.availability?.timezone ? `Remote (${profile.availability.timezone})` : 'Remote • Global');
  const isAvailable =
    (profile.availability?.days?.length || 0) > 0 || ['mentor', 'both'].includes(profile.mode);
  const completedSessions =
    profile.stats?.totalSessionsCompleted ?? profile.stats?.completedMentorships ?? 0;

  return (
    <Card className="overflow-hidden border-[#E5E7EB] shadow-[0_10px_35px_rgba(23,32,51,0.06)] dark:border-slate-800">
      {/* Refined Professional Cover */}
      <div className="relative h-36 w-full overflow-hidden bg-[#13256B] sm:h-44">
        <img
          src="/images/mentors-community.jpg"
          alt="Professional mentorship community workspace"
          className="animate-hero-zoom h-full w-full object-cover object-center opacity-40"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/92 via-[#1C3593]/75 to-[#4338CA]/55"
          aria-hidden="true"
        />

        {/* Top right utility bar on cover */}
        <div className="relative z-10 flex items-center justify-between px-5 pt-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {profile.isDemo && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 text-[11px] font-semibold text-amber-100 backdrop-blur-md">
                <Sparkles className="h-3 w-3" />
                Demo Preview Profile
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${
                  isMentorMode
                    ? isAvailable
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-300'
                    : 'bg-sky-400'
                }`}
              />
              {isMentorMode
                ? isAvailable
                  ? 'Available for Mentorship'
                  : 'Availability Limited'
                : 'Learner Profile'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onShareProfile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share Profile</span>
            </button>
            {!isOwnProfile && isAuthenticated && !profile.isDemo && (
              <button
                type="button"
                onClick={onOpenReport}
                aria-label="Report user"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 p-1.5 text-white/85 backdrop-blur-md transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        {/* Avatar + Identity + Primary Actions */}
        <div className="relative z-10 -mt-14 flex flex-col gap-5 lg:-mt-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="relative w-fit shrink-0 rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-700">
              <Avatar
                src={profile.profileImage}
                name={profile.fullName}
                className="h-28 w-28 rounded-xl sm:h-32 sm:w-32"
              />
              {profile.isVerified !== false && (
                <span
                  title="Verified SkillSwap Member"
                  className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#4338CA] text-white shadow-md dark:border-slate-900"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              )}
            </div>

            <div className="space-y-1.5 pb-1 sm:pt-16 lg:pt-20">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172033] dark:text-white sm:text-3xl">
                  {profile.fullName}
                </h1>
                {profile.isVerified !== false && (
                  <Badge variant="emerald" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
                <Badge variant="indigo">{MODE_LABELS[profile.mode] || 'Member'}</Badge>
                <LevelBadge
                  levelName={
                    profile.levelName || profile.levelInfo?.currentLevel?.name || 'Beginner'
                  }
                />
              </div>

              <p className="text-base font-medium text-[#172033]/90 dark:text-slate-200">
                {designation}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                {(company || profile.professionOrEducation) && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]/80 dark:text-slate-300">
                    <Building2 className="h-3.5 w-3.5 text-[#4338CA]" />
                    {company || profile.professionOrEducation}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#4338CA]" />
                  {location}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Briefcase className="h-3.5 w-3.5 text-[#4338CA]" />
                  {profile.yearsOfExperience || 0} yrs experience
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#172033] tabular-nums dark:text-slate-200">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {profile.totalReviews > 0
                    ? `${Number(profile.averageRating || 0).toFixed(1)} (${profile.totalReviews} reviews)`
                    : isMentorMode
                    ? 'New Mentor'
                    : 'Learner Member'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 lg:pb-1">
            {isOwnProfile ? (
              <Link to="/my-profile">
                <Button variant="outline">Edit My Profile</Button>
              </Link>
            ) : (
              <>
                {activeMentorship ? (
                  <>
                    <Link to={`/mentorships/${activeMentorship._id}`}>
                      <Button className="shadow-sm">
                        <MessageSquare className="h-4 w-4" />
                        Open Mentorship Workspace
                      </Button>
                    </Link>
                    <a href="#availability">
                      <Button variant="secondary">Book Session Slot</Button>
                    </a>
                  </>
                ) : pendingRequest ? (
                  <Link to="/requests">
                    <Button variant="secondary">
                      <Clock className="h-4 w-4" />
                      Request Pending Approval
                    </Button>
                  </Link>
                ) : (
                  canRequestMentorship && (
                    <Button onClick={onOpenMentorshipRequest} className="shadow-sm">
                      <Send className="h-4 w-4" />
                      Request Mentorship
                    </Button>
                  )
                )}
                {!activeMentorship && !pendingRequest && canRequestMentorship && (
                  <Button variant="secondary" onClick={onOpenExchangeRequest}>
                    <ArrowLeftRight className="h-4 w-4" />
                    Send Skill Exchange
                  </Button>
                )}
                {!profile.isDemo && !isAdmin && onOpenChat && (
                  <Button variant="outline" onClick={onOpenChat} loading={chatPending}>
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </Button>
                )}
                {isMentorMode && !profile.isDemo && !isAdmin && (
                  <Button
                    variant={isSaved ? 'secondary' : 'outline'}
                    onClick={onToggleSave}
                    loading={savePending}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'Saved' : 'Save to Wishlist'}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Short Introduction + Social Links */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-t border-[#E5E7EB] pt-5 dark:border-slate-800 sm:flex-row sm:items-center">
          <p className="max-w-3xl text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
            {profile.headline && profile.headline !== designation
              ? profile.headline
              : profile.bio
              ? profile.bio.slice(0, 180) + (profile.bio.length > 180 ? '…' : '')
              : 'Dedicated community practitioner ready to share real-world insights and collaborate on skill growth.'}
          </p>

          {(profile.socialLinks?.linkedin || profile.socialLinks?.portfolio) && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {profile.socialLinks?.linkedin && (
                <a
                  href={normalizeUrl(profile.socialLinks.linkedin)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#4338CA]/40 hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Linkedin className="h-3.5 w-3.5 text-[#0A66C2]" />
                  LinkedIn
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
              {profile.socialLinks?.portfolio && (
                <a
                  href={normalizeUrl(profile.socialLinks.portfolio)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#4338CA]/40 hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Globe className="h-3.5 w-3.5 text-[#4338CA]" />
                  Portfolio
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Highlights Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Completed Sessions
            </p>
            <p className="mt-0.5 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
              {completedSessions}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Active Mentorships
            </p>
            <p className="mt-0.5 font-display text-xl font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {profile.stats?.activeMentorships ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Mentor Rating
            </p>
            <p className="mt-0.5 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
              {profile.totalReviews > 0
                ? `${Number(profile.averageRating || 0).toFixed(1)} / 5`
                : 'New'}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Response Pace
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-emerald-400">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {profile.mentorshipInfo?.responseTime?.replace('Usually responds ', '') ||
                  'Within 24h'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
