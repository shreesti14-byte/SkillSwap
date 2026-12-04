import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { LevelBadge } from '../common/LevelBadge';
import { StarRating } from '../common/States';
import { SkillDomainIcon } from '../brand/SkillVisuals';
import { MODE_LABELS } from '../../utils/constants';

export const MentorCard = memo(
  ({
    mentor,
    isSaved = false,
    onToggleSave,
    saving = false,
    viewMode = 'grid',
    showSaveButton = true,
  }) => {
    const skillsTaught = mentor.skillsTaught || [];
    const primarySkill = skillsTaught[0];
    const days = mentor.availability?.days || [];
    const slots = mentor.availability?.timeSlots || [];

    if (viewMode === 'list') {
      return (
        <Card hover className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <Avatar src={mentor.profileImage} name={mentor.fullName} size="lg" />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/profile/${mentor._id}`}
                    className="text-base font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white dark:hover:text-indigo-400"
                  >
                    {mentor.fullName}
                  </Link>
                  <Badge variant="indigo">{MODE_LABELS[mentor.mode] || 'Mentor'}</Badge>
                  <LevelBadge levelName={mentor.levelName || 'Beginner'} />
                  <Badge variant="neutral" className="capitalize">
                    {mentor.experienceLevel}
                  </Badge>
                </div>
                <p className="text-sm text-[#64748B] dark:text-slate-300">
                  {mentor.headline || mentor.professionOrEducation || 'Community Mentor'}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-slate-400">
                  <StarRating rating={mentor.averageRating} totalReviews={mentor.totalReviews} />
                  {days.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {days.slice(0, 3).join(', ')}
                      {days.length > 3 ? ` +${days.length - 3}` : ''}
                    </span>
                  )}
                </div>
                {skillsTaught.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skillsTaught.slice(0, 4).map((skill) => (
                      <Badge key={skill._id} variant="neutral">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
              <Link to={`/profile/${mentor._id}`} className="w-full sm:w-auto">
                <Button size="sm" className="w-full">
                  View Profile
                </Button>
              </Link>
              {showSaveButton && onToggleSave && (
                <Button
                  variant={isSaved ? 'secondary' : 'outline'}
                  size="sm"
                  loading={saving}
                  onClick={() => onToggleSave(mentor._id, isSaved)}
                  className="w-full sm:w-auto"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </Button>
              )}
            </div>
          </div>
        </Card>
      );
    }

    return (
      <Card hover className="group flex flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="rounded-full transition-transform duration-300 group-hover:scale-105">
                <Avatar src={mentor.profileImage} name={mentor.fullName} size="md" />
              </div>
              <div className="min-w-0">
                <Link
                  to={`/profile/${mentor._id}`}
                  className="block truncate text-base font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white dark:hover:text-indigo-400"
                >
                  {mentor.fullName}
                </Link>
                <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                  {mentor.professionOrEducation || MODE_LABELS[mentor.mode]}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {primarySkill && (
                <SkillDomainIcon
                  categoryName={primarySkill.category?.name}
                  skillName={primarySkill.name}
                  size="sm"
                />
              )}
              {showSaveButton && onToggleSave && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onToggleSave(mentor._id, isSaved)}
                  aria-label={isSaved ? 'Remove from saved mentors' : 'Save mentor'}
                  className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-400'
                      : 'text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
            {mentor.headline || mentor.bio || 'Ready to guide learners with practical mentorship.'}
          </p>

          {mentor.matchExplanation && (
            <p className="mt-2.5 flex items-start gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-2 text-xs text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{mentor.matchExplanation}</span>
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {skillsTaught.slice(0, 3).map((skill) => (
              <Badge key={skill._id} variant="indigo">
                {skill.name}
              </Badge>
            ))}
            {skillsTaught.length > 3 && (
              <Badge variant="neutral">+{skillsTaught.length - 3} more</Badge>
            )}
          </div>
        </div>

        <div className="mt-5 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StarRating rating={mentor.averageRating} totalReviews={mentor.totalReviews} />
            <div className="flex items-center gap-1.5">
              <LevelBadge levelName={mentor.levelName || 'Beginner'} />
              <Badge variant="neutral" className="capitalize">
                {mentor.experienceLevel}
              </Badge>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {days.length > 0
                ? `${days.slice(0, 2).join(', ')}${days.length > 2 ? ` +${days.length - 2}` : ''}`
                : 'Flexible schedule'}
            </span>
            {slots.length > 0 && (
              <span className="hidden truncate sm:inline">• {slots[0].split(' ')[0]}</span>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <Link to={`/profile/${mentor._id}`} className="flex-1">
              <Button size="sm" className="w-full">
                View Profile
              </Button>
            </Link>
            {showSaveButton && onToggleSave && (
              <Button
                variant="outline"
                size="sm"
                loading={saving}
                onClick={() => onToggleSave(mentor._id, isSaved)}
              >
                {isSaved ? 'Saved' : 'Save Mentor'}
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  }
);
MentorCard.displayName = 'MentorCard';
