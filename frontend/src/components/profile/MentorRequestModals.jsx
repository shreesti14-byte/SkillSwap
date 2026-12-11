import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeftRight, Calendar, Send, Sparkles } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService, requestService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/FormControls';
import { Modal } from '../common/Modal';

const mentorshipRequestSchema = z
  .object({
    skillId: z.string().optional().default(''),
    skillName: z.string().max(120).optional().default(''),
    learningObjective: z
      .string()
      .min(10, 'Describe your learning goal (at least 10 characters)')
      .max(500),
    message: z
      .string()
      .min(10, 'Write a personal intro (at least 10 characters)')
      .max(1000),
    preferredDate: z.string().optional().default(''),
    preferredSlot: z.string().optional().default(''),
    durationMinutes: z.coerce.number().min(15).max(240).default(60),
    meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).default('Online Video'),
    preferredSchedule: z.string().max(200).optional().default(''),
  })
  .refine((data) => Boolean(data.skillId?.trim() || data.skillName?.trim()), {
    message: 'Please select or enter a skill/topic you want to learn',
    path: ['skillName'],
  });

const exchangeRequestSchema = z
  .object({
    skillId: z.string().optional().default(''),
    skillName: z.string().max(120).optional().default(''),
    offeredSkillId: z.string().optional().default(''),
    offeredSkillName: z
      .string()
      .min(2, 'Specify a skill you can teach in exchange')
      .max(120),
    learningObjective: z
      .string()
      .min(10, 'Describe your exchange goal (at least 10 characters)')
      .max(500),
    message: z
      .string()
      .min(10, 'Introduce yourself and what you can teach (at least 10 characters)')
      .max(1000),
    preferredSchedule: z.string().max(200).optional().default(''),
  })
  .refine((data) => Boolean(data.skillId?.trim() || data.skillName?.trim()), {
    message: 'Please select or enter a skill/topic you want to learn',
    path: ['skillName'],
  });

const reportSchema = z.object({
  reason: z.enum([
    'spam',
    'harassment',
    'inappropriate_content',
    'misleading_profile',
    'no_show',
    'other',
  ]),
  description: z.string().min(10, 'Please provide at least 10 characters of context').max(1000),
});

export const MentorRequestModals = ({
  profile,
  userId,
  viewerTeachSkills = [],
  bookingSelection,
  requestOpen,
  onCloseRequest,
  exchangeOpen,
  onCloseExchange,
  reportOpen,
  onCloseReport,
}) => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const skillsTaught = profile?.skillsTaught || [];
  const skillsWanted = profile?.skillsWanted || [];

  const mutualMatches = useMemo(() => {
    const wantedSet = new Set(skillsWanted.map((s) => s.name.toLowerCase()));
    return viewerTeachSkills.filter((s) => wantedSet.has(s.name.toLowerCase()));
  }, [viewerTeachSkills, skillsWanted]);

  const requestForm = useForm({
    resolver: zodResolver(mentorshipRequestSchema),
    defaultValues: {
      skillId: skillsTaught[0]?._id || '',
      skillName: skillsTaught.length === 0 ? profile?.headline || '1:1 Mentorship' : '',
      learningObjective: '',
      message: '',
      preferredDate: '',
      preferredSlot: '',
      durationMinutes: 60,
      meetingMode: 'Online Video',
      preferredSchedule: '',
    },
  });

  useEffect(() => {
    if (requestOpen) {
      requestForm.reset({
        skillId: skillsTaught[0]?._id || '',
        skillName:
          skillsTaught.length === 0
            ? profile?.headline || profile?.professionOrEducation || '1:1 Mentorship'
            : '',
        learningObjective: '',
        message: '',
        preferredDate: bookingSelection?.preferredDate || '',
        preferredSlot: bookingSelection?.preferredSlot || '',
        durationMinutes: bookingSelection?.durationMinutes || 60,
        meetingMode: bookingSelection?.meetingMode || 'Online Video',
        preferredSchedule:
          bookingSelection?.preferredDate && bookingSelection?.preferredSlot
            ? `${bookingSelection.preferredDate} at ${bookingSelection.preferredSlot} • ${bookingSelection.durationMinutes} min (${bookingSelection.meetingMode})`
            : '',
      });
    }
  }, [requestOpen, bookingSelection, skillsTaught, profile?.headline, profile?.professionOrEducation, requestForm]);

  const exchangeForm = useForm({
    resolver: zodResolver(exchangeRequestSchema),
    defaultValues: {
      skillId: skillsTaught[0]?._id || '',
      skillName: skillsTaught.length === 0 ? profile?.headline || '1:1 Mentorship' : '',
      offeredSkillId: '',
      offeredSkillName: '',
      learningObjective: '',
      message: '',
      preferredSchedule: '',
    },
  });

  useEffect(() => {
    if (exchangeOpen) {
      const preferredOffered = mutualMatches[0] || viewerTeachSkills[0] || null;
      exchangeForm.reset({
        skillId: skillsTaught[0]?._id || '',
        skillName:
          skillsTaught.length === 0
            ? profile?.headline || profile?.professionOrEducation || '1:1 Mentorship'
            : '',
        offeredSkillId: preferredOffered?._id || '',
        offeredSkillName: preferredOffered?.name || '',
        learningObjective: '',
        message: '',
        preferredSchedule: '',
      });
    }
  }, [exchangeOpen, mutualMatches, viewerTeachSkills, skillsTaught, profile?.headline, profile?.professionOrEducation, exchangeForm]);

  const reportForm = useForm({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: 'inappropriate_content', description: '' },
  });

  const sendRequestMutation = useMutation({
    mutationFn: (values) => {
      if (profile?.isDemo) {
        return Promise.reject(
          new Error(
            'This is a development demo profile. Open a real mentor profile to submit requests to the database.'
          )
        );
      }
      return requestService.createRequest({
        receiverId: userId,
        requestType: 'mentorship',
        ...values,
      });
    },
    onSuccess: () => {
      toast.success('Mentorship request sent! The mentor has been notified.');
      queryClient.invalidateQueries({ queryKey: ['requests-sent'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile', userId] });
      onCloseRequest();
      requestForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const sendExchangeMutation = useMutation({
    mutationFn: (values) => {
      if (profile?.isDemo) {
        return Promise.reject(
          new Error(
            'This is a development demo profile. Open a real mentor profile to send skill exchange requests.'
          )
        );
      }
      return requestService.createRequest({
        receiverId: userId,
        requestType: 'skill_exchange',
        skillId: values.skillId,
        offeredSkillId: values.offeredSkillId || undefined,
        offeredSkillName: values.offeredSkillName,
        learningObjective: values.learningObjective,
        message: values.message,
        preferredSchedule: values.preferredSchedule,
      });
    },
    onSuccess: () => {
      toast.success('Skill exchange request sent! Track status in Requests.');
      queryClient.invalidateQueries({ queryKey: ['requests-sent'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile', userId] });
      onCloseExchange();
      exchangeForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reportMutation = useMutation({
    mutationFn: (values) =>
      engagementService.createReport({
        reportedUserId: userId,
        ...values,
      }),
    onSuccess: () => {
      toast.success('Report submitted for admin review.');
      onCloseReport();
      reportForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <>
      {/* 1. Mentorship Request Modal */}
      <Modal
        isOpen={requestOpen}
        onClose={onCloseRequest}
        title={`Request Mentorship from ${profile?.fullName}`}
        subtitle="Share your learning goal and preferred time slot."
      >
        <form
          onSubmit={requestForm.handleSubmit((vals) => sendRequestMutation.mutate(vals))}
          className="space-y-4"
        >
          {skillsTaught.length > 0 ? (
            <Select
              label="Skill you want to learn"
              required
              error={requestForm.formState.errors.skillId?.message}
              {...requestForm.register('skillId')}
            >
              {skillsTaught.map((skill) => (
                <option key={skill._id} value={skill._id}>
                  {skill.name} ({skill.proficiencyLevel})
                </option>
              ))}
            </Select>
          ) : (
            <Input
              label="Topic / Skill you want to learn"
              required
              placeholder="e.g. Data Structures, Web Development, Career Guidance"
              error={requestForm.formState.errors.skillName?.message}
              {...requestForm.register('skillName')}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Preferred Date"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              {...requestForm.register('preferredDate')}
            />
            <Input
              label="Preferred Time (HH:MM)"
              type="time"
              {...requestForm.register('preferredSlot')}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Session Duration" {...requestForm.register('durationMinutes')}>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
            </Select>
            <Select label="Meeting Mode" {...requestForm.register('meetingMode')}>
              <option value="Online Video">Online Video</option>
              <option value="In-Person">In-Person</option>
              <option value="Async / Chat">Async / Chat</option>
            </Select>
          </div>

          {bookingSelection?.preferredDate && bookingSelection?.preferredSlot && (
            <div className="flex items-center gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/70 px-3 py-2 text-xs text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                Pre-filled from calendar: {bookingSelection.preferredDate} at{' '}
                {bookingSelection.preferredSlot}
              </span>
            </div>
          )}

          <Textarea
            label="Learning Objective"
            rows={2}
            required
            placeholder="e.g. Build a production-ready React + Node.js app with clean architecture"
            error={requestForm.formState.errors.learningObjective?.message}
            {...requestForm.register('learningObjective')}
          />

          <Textarea
            label="Personal Message"
            rows={3}
            required
            placeholder="Introduce yourself, your current background, and what kind of guidance would help most..."
            error={requestForm.formState.errors.message?.message}
            {...requestForm.register('message')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onCloseRequest}>
              Cancel
            </Button>
            <Button type="submit" loading={sendRequestMutation.isPending}>
              <Send className="h-4 w-4" />
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* 2. Skill Exchange Request Modal */}
      <Modal
        isOpen={exchangeOpen}
        onClose={onCloseExchange}
        title={`Send Skill Exchange Request`}
        subtitle={`Propose a mutual skill swap with ${profile?.fullName}.`}
      >
        <form
          onSubmit={exchangeForm.handleSubmit((vals) => sendExchangeMutation.mutate(vals))}
          className="space-y-4"
        >
          {mutualMatches.length > 0 && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D] dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
              <p className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                Mutual Skill Exchange Match!
              </p>
              <p className="mt-1">
                {profile?.fullName} wants to learn{' '}
                <strong>{mutualMatches.map((m) => m.name).join(', ')}</strong>, which you teach!
              </p>
            </div>
          )}

          {viewerTeachSkills.length > 0 ? (
            <Select
              label="Skill you can teach in exchange"
              required
              value={exchangeForm.watch('offeredSkillId')}
              onChange={(e) => {
                const chosenId = e.target.value;
                exchangeForm.setValue('offeredSkillId', chosenId);
                const found = viewerTeachSkills.find((s) => s._id === chosenId);
                if (found) exchangeForm.setValue('offeredSkillName', found.name);
              }}
            >
              {viewerTeachSkills.map((s) => {
                const isMatch = skillsWanted.some(
                  (w) => w.name.toLowerCase() === s.name.toLowerCase()
                );
                return (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.proficiencyLevel}){isMatch ? ' ★ Mutual Match' : ''}
                  </option>
                );
              })}
            </Select>
          ) : (
            <div className="space-y-2">
              <Input
                label="Skill you can teach in exchange"
                required
                placeholder={
                  skillsWanted[0]?.name
                    ? `e.g. ${skillsWanted[0].name}`
                    : 'e.g. UI/UX Design or Python'
                }
                error={exchangeForm.formState.errors.offeredSkillName?.message}
                {...exchangeForm.register('offeredSkillName')}
              />
              <p className="text-[11px] text-[#64748B]">
                Tip: Add your teaching skills in{' '}
                <Link to="/my-skills" className="font-medium text-[#4338CA] hover:underline">
                  My Skills
                </Link>{' '}
                to unlock automatic mutual-match detection.
              </p>
            </div>
          )}

          {skillsTaught.length > 0 ? (
            <Select
              label={`Skill you want to learn from ${profile?.fullName?.split(' ')[0]}`}
              required
              error={exchangeForm.formState.errors.skillId?.message}
              {...exchangeForm.register('skillId')}
            >
              {skillsTaught.map((skill) => (
                <option key={skill._id} value={skill._id}>
                  {skill.name} ({skill.proficiencyLevel})
                </option>
              ))}
            </Select>
          ) : (
            <Input
              label={`Topic / Skill you want to learn from ${profile?.fullName?.split(' ')[0]}`}
              required
              placeholder="e.g. Web Development, System Design"
              error={exchangeForm.formState.errors.skillName?.message}
              {...exchangeForm.register('skillName')}
            />
          )}

          {skillsWanted.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
              <span>Mentor wants to learn:</span>
              {skillsWanted.map((w) => (
                <Badge key={w._id} variant="neutral">
                  {w.name}
                </Badge>
              ))}
            </div>
          )}

          <Textarea
            label="Exchange Proposal / Goal"
            rows={2}
            required
            placeholder="e.g. Happy to trade 2 Figma UI review sessions for 2 React architecture sessions."
            error={exchangeForm.formState.errors.learningObjective?.message}
            {...exchangeForm.register('learningObjective')}
          />

          <Textarea
            label="Message"
            rows={3}
            required
            placeholder="Share your background in the skill you're offering and what you'd like to focus on..."
            error={exchangeForm.formState.errors.message?.message}
            {...exchangeForm.register('message')}
          />

          <Input
            label="Preferred Schedule (optional)"
            placeholder="e.g. Weekday evenings or Saturday mornings"
            {...exchangeForm.register('preferredSchedule')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onCloseExchange}>
              Cancel
            </Button>
            <Button type="submit" loading={sendExchangeMutation.isPending}>
              <ArrowLeftRight className="h-4 w-4" />
              Send Skill Exchange Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* 3. Report User Modal */}
      <Modal
        isOpen={reportOpen}
        onClose={onCloseReport}
        title={`Report ${profile?.fullName}`}
        subtitle="Submitted reports are reviewed by platform administrators."
      >
        <form
          onSubmit={reportForm.handleSubmit((vals) => reportMutation.mutate(vals))}
          className="space-y-4"
        >
          <Select
            label="Reason"
            required
            error={reportForm.formState.errors.reason?.message}
            {...reportForm.register('reason')}
          >
            <option value="inappropriate_content">Inappropriate Content</option>
            <option value="spam">Spam or Solicitation</option>
            <option value="harassment">Harassment</option>
            <option value="misleading_profile">Misleading Profile</option>
            <option value="no_show">Repeated Session No-Show</option>
            <option value="other">Other</option>
          </Select>

          <Textarea
            label="Details"
            rows={3}
            required
            placeholder="Describe what happened..."
            error={reportForm.formState.errors.description?.message}
            {...reportForm.register('description')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onCloseReport}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={reportMutation.isPending}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
