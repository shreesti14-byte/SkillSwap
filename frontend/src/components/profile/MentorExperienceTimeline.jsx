import { Award, Briefcase, CheckCircle2, Clock, GraduationCap, Languages, Layers, ShieldCheck, Video } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Card } from '../common/Card';

export const MentorExperienceTimeline = ({ profile }) => {
  const experiences = profile.experiences || [];
  const education = profile.education || [];
  const certifications = profile.certifications || [];
  const info = profile.mentorshipInfo || {};

  const languages = info.languages?.length ? info.languages : ['English'];
  const supportedLevels = info.supportedLevels?.length
    ? info.supportedLevels
    : ['Beginner', 'Intermediate', 'Advanced'];
  const sessionDurations = info.sessionDurations?.length ? info.sessionDurations : [30, 45, 60];
  const deliveryModes = info.deliveryModes?.length ? info.deliveryModes : ['Online Video'];
  const completedSessions =
    profile.stats?.totalSessionsCompleted ?? profile.stats?.completedMentorships ?? 0;

  return (
    <div className="space-y-6">
      {/* Professional Experience & Education Timeline */}
      <Card id="experience" className="scroll-mt-24 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
              <Briefcase className="h-5 w-5 text-[#4338CA]" />
              Experience &amp; Credentials
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Industry career background, education, and verified certifications.
            </p>
          </div>
          <Badge variant="neutral" className="tabular-nums">
            {profile.yearsOfExperience || 0}+ yrs industry experience
          </Badge>
        </div>

        {/* Career Timeline */}
        {experiences.length > 0 ? (
          <div className="relative space-y-6 pl-6 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E5E7EB] dark:before:bg-slate-800">
            {experiences.map((exp, idx) => (
              <div key={`${exp.company}-${idx}`} className="relative">
                <span className="absolute -left-6 top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#4338CA] bg-white dark:bg-slate-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4338CA]" />
                </span>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/60 p-4 transition-colors hover:border-[#C7D2FE] dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[#172033] dark:text-white">{exp.role}</h3>
                      <p className="text-sm font-medium text-[#4338CA] dark:text-indigo-400">
                        {exp.company}
                      </p>
                    </div>
                    {exp.duration && (
                      <Badge variant="neutral" className="tabular-nums">
                        {exp.duration}
                      </Badge>
                    )}
                  </div>
                  {exp.description && (
                    <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                      {exp.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-[#172033] dark:text-white">
                  {profile.designation || profile.professionOrEducation || 'Industry Practitioner'}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  {profile.company ? `${profile.company} • ` : ''}
                  {profile.yearsOfExperience || 0} years of experience •{' '}
                  <span className="capitalize">{profile.experienceLevel || 'experienced'}</span> level
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Education & Certifications */}
        {(education.length > 0 || certifications.length > 0) && (
          <div className="mt-6 grid gap-4 border-t border-[#E5E7EB] pt-5 dark:border-slate-800 sm:grid-cols-2">
            {education.length > 0 && (
              <div>
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <GraduationCap className="h-4 w-4 text-[#4338CA]" />
                  Education
                </h3>
                <div className="space-y-2.5">
                  {education.map((edu, idx) => (
                    <div
                      key={`${edu.institution}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] p-3 dark:border-slate-800"
                    >
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        {edu.degree}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {edu.institution} {edu.year ? `• ${edu.year}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <Award className="h-4 w-4 text-[#15803D]" />
                  Certifications
                </h3>
                <div className="space-y-2.5">
                  {certifications.map((cert, idx) => (
                    <div
                      key={`${cert.name}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] p-3 dark:border-slate-800"
                    >
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        {cert.name}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {cert.issuer} {cert.year ? `• ${cert.year}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Mentorship Information Card */}
      <Card className="p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
          <ShieldCheck className="h-5 w-5 text-[#15803D]" />
          Mentorship Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Layers className="h-3.5 w-3.5 text-[#4338CA]" />
              Learner Levels Supported
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {supportedLevels.map((lvl) => (
                <Badge key={lvl} variant="indigo">
                  {lvl}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Clock className="h-3.5 w-3.5 text-[#4338CA]" />
              Session Duration Options
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172033] tabular-nums dark:text-white">
              {sessionDurations.map((d) => `${d} min`).join(' / ')}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Video className="h-3.5 w-3.5 text-[#4338CA]" />
              Format &amp; Availability
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172033] dark:text-white">
              {deliveryModes.join(', ')}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Languages className="h-3.5 w-3.5 text-[#4338CA]" />
              Languages Spoken
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172033] dark:text-white">
              {languages.join(', ')}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
              Completed Sessions
            </p>
            <p className="mt-2 font-display text-lg font-bold text-[#172033] tabular-nums dark:text-white">
              {completedSessions} sessions
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Briefcase className="h-3.5 w-3.5 text-[#4338CA]" />
              Teaching Experience
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172033] tabular-nums dark:text-white">
              {profile.yearsOfExperience || 0} years •{' '}
              <span className="capitalize">{profile.experienceLevel || 'Experienced'}</span>
            </p>
          </div>
        </div>

        {profile.availability?.notes && (
          <div className="mt-4 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-3.5 text-xs text-[#4338CA] dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-300">
            <span className="font-semibold">Mentorship Preference: </span>
            {profile.availability.notes}
          </div>
        )}
      </Card>
    </div>
  );
};
