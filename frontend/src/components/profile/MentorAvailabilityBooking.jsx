import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Coins, Lock, Send, Video } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input } from '../common/FormControls';

const SLOT_BUCKET_MAP = {
  'Morning (8am-12pm)': [
    { value: '09:00', label: '9:00 AM' },
    { value: '10:30', label: '10:30 AM' },
  ],
  'Afternoon (12pm-5pm)': [
    { value: '13:00', label: '1:00 PM' },
    { value: '15:00', label: '3:00 PM' },
  ],
  'Evening (5pm-9pm)': [
    { value: '17:30', label: '5:30 PM' },
    { value: '19:00', label: '7:00 PM' },
  ],
  'Night (9pm-11pm)': [{ value: '20:30', label: '8:30 PM' }],
};

const DEFAULT_TIME_SLOTS = [
  { value: '10:00', label: '10:00 AM' },
  { value: '14:00', label: '2:00 PM' },
  { value: '18:00', label: '6:00 PM' },
];

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const MentorAvailabilityBooking = ({
  profile,
  isOwnProfile,
  canRequestMentorship,
  activeMentorship = null,
  pendingRequest = null,
  creditBalance = 0,
  cost30 = 20,
  cost60 = 40,
  bookingLoading = false,
  onDirectBookSlot,
  onBookSlot,
}) => {
  const availableDays = profile.availability?.days || [];
  const configuredBuckets = profile.availability?.timeSlots || [];
  const durations = profile.mentorshipInfo?.sessionDurations?.length
    ? profile.mentorshipInfo.sessionDurations
    : [30, 45, 60];
  const deliveryModes = profile.mentorshipInfo?.deliveryModes?.length
    ? profile.mentorshipInfo.deliveryModes
    : ['Online Video', 'Async / Chat'];

  const bookedSet = useMemo(() => {
    const set = new Set();
    (profile.bookedSlots || []).forEach((item) => {
      if (item.date && item.slot) {
        set.add(`${item.date}|${item.slot}`);
      }
    });
    return set;
  }, [profile.bookedSlots]);

  const calendarDays = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 1; i <= 14; i += 1) {
      const dateObj = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const dayName = WEEKDAY_NAMES[dateObj.getDay()];
      const isoDate = dateObj.toISOString().slice(0, 10);
      const isAvailableDay =
        availableDays.length === 0 || availableDays.includes(dayName);

      if (isAvailableDay) {
        list.push({
          isoDate,
          dayShort: dayName.slice(0, 3),
          dayFull: dayName,
          dateNum: dateObj.getDate(),
          monthShort: dateObj.toLocaleDateString('en-US', { month: 'short' }),
        });
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [availableDays]);

  const timeSlots = useMemo(() => {
    if (configuredBuckets.length === 0) return DEFAULT_TIME_SLOTS;
    const seen = new Set();
    const slots = [];
    configuredBuckets.forEach((bucket) => {
      (SLOT_BUCKET_MAP[bucket] || []).forEach((s) => {
        if (!seen.has(s.value)) {
          seen.add(s.value);
          slots.push(s);
        }
      });
    });
    return slots.length > 0 ? slots : DEFAULT_TIME_SLOTS;
  }, [configuredBuckets]);

  const [selectedDate, setSelectedDate] = useState(calendarDays[0]?.isoDate || '');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [selectedDuration, setSelectedDuration] = useState(durations.includes(60) ? 60 : durations[0]);
  const [selectedMode, setSelectedMode] = useState(deliveryModes[0] || 'Online Video');
  const [sessionTitle, setSessionTitle] = useState('');

  const activeDate = calendarDays.some((d) => d.isoDate === selectedDate)
    ? selectedDate
    : calendarDays[0]?.isoDate || '';

  const slotCost = Number(selectedDuration) <= 30 ? cost30 : cost60;
  const insufficientCredits = Boolean(activeMentorship) && slotCost > creditBalance;

  const handleConfirm = () => {
    if (!activeDate || !selectedSlot) return;
    if (activeMentorship && onDirectBookSlot) {
      onDirectBookSlot({
        preferredDate: activeDate,
        preferredSlot: selectedSlot,
        durationMinutes: selectedDuration,
        meetingMode: selectedMode,
        title: sessionTitle.trim(),
      });
      return;
    }
    onBookSlot?.({
      preferredDate: activeDate,
      preferredSlot: selectedSlot,
      durationMinutes: selectedDuration,
      meetingMode: selectedMode,
    });
  };

  return (
    <Card
      id="availability"
      className="scroll-mt-24 border-[#E5E7EB] p-5 shadow-[0_8px_30px_rgba(23,32,51,0.06)] dark:border-slate-800"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#172033] dark:text-white">
            <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
            Book a Session
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
            Select an open date &amp; slot ({profile.availability?.timezone || 'UTC'})
          </p>
        </div>
        <Badge variant="emerald" className="shrink-0">
          {activeMentorship ? 'Accepted • Book Directly' : 'Live Slots'}
        </Badge>
      </div>

      {/* Weekly Days Pill Summary */}
      {availableDays.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {availableDays.map((d) => (
            <span
              key={d}
              className="rounded-lg border border-[#C7D2FE] bg-[#EEF2FF]/70 px-2 py-0.5 text-[11px] font-medium text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
            >
              {d.slice(0, 3)}
            </span>
          ))}
        </div>
      )}

      {/* Date Picker Strip */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-semibold text-[#172033] dark:text-slate-200">
          1. Choose Date
        </p>
        <div className="grid grid-cols-3 gap-2">
          {calendarDays.map((day) => {
            const isSelected = activeDate === day.isoDate;
            return (
              <button
                key={day.isoDate}
                type="button"
                onClick={() => {
                  setSelectedDate(day.isoDate);
                  setSelectedSlot('');
                }}
                className={`rounded-xl border px-2 py-2 text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#4338CA] bg-[#4338CA] text-white shadow-sm'
                    : 'border-[#E5E7EB] bg-[#F8F9FC] text-[#172033] hover:border-[#C7D2FE] hover:bg-[#EEF2FF]/60 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200'
                }`}
              >
                <p
                  className={`text-[10px] font-medium uppercase ${
                    isSelected ? 'text-indigo-100' : 'text-[#64748B]'
                  }`}
                >
                  {day.dayShort}
                </p>
                <p className="font-display text-sm font-bold tabular-nums">
                  {day.monthShort} {day.dateNum}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Slot Selector */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#172033] dark:text-slate-200">
            2. Available Time Slots
          </p>
          <span className="text-[10px] text-[#64748B]">Booked slots disabled</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {timeSlots.map((slot) => {
            const isBooked = bookedSet.has(`${activeDate}|${slot.value}`);
            const isSelected = selectedSlot === slot.value && !isBooked;
            return (
              <button
                key={slot.value}
                type="button"
                disabled={isBooked}
                onClick={() => setSelectedSlot(slot.value)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold tabular-nums transition-all ${
                  isBooked
                    ? 'cursor-not-allowed border-[#E5E7EB] bg-slate-100 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500'
                    : isSelected
                    ? 'cursor-pointer border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] ring-1 ring-[#4338CA] dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'cursor-pointer border-[#E5E7EB] bg-white text-[#172033] hover:border-[#C7D2FE] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {isBooked ? (
                  <Lock className="h-3 w-3 shrink-0" />
                ) : (
                  <Clock className="h-3 w-3 shrink-0 text-[#4338CA]" />
                )}
                <span>{isBooked ? `${slot.label} (Booked)` : slot.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Session Duration */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-semibold text-[#172033] dark:text-slate-200">
          3. Duration
        </p>
        <div className="flex flex-wrap gap-2">
          {durations.map((dur) => (
            <button
              key={dur}
              type="button"
              onClick={() => setSelectedDuration(dur)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                selectedDuration === dur
                  ? 'border-[#4338CA] bg-[#4338CA] text-white'
                  : 'border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#C7D2FE] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {dur} min
            </button>
          ))}
        </div>
      </div>

      {/* Meeting Mode */}
      <div className="mb-5">
        <p className="mb-2 text-xs font-semibold text-[#172033] dark:text-slate-200">
          4. Meeting Mode
        </p>
        <div className="flex flex-wrap gap-2">
          {deliveryModes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedMode === mode
                  ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#C7D2FE] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Video className="h-3 w-3" />
              {mode}
            </button>
          ))}
        </div>
      </div>

      {isOwnProfile ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 text-center text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
          This is how learners preview and book your available slots.
        </div>
      ) : !canRequestMentorship ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 text-center text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
          This member is not currently accepting session requests.
        </div>
      ) : activeMentorship ? (
        <div className="space-y-3">
          <Input
            label="Session Topic (optional)"
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
            placeholder={`e.g. ${activeMentorship.skillName || 'Mentorship'} 1:1 Check-in`}
          />
          <div className="flex items-center justify-between rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/70 px-3 py-2 text-xs text-[#172033] dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Coins className="h-3.5 w-3.5 text-[#4338CA]" />
              Cost: <strong className="tabular-nums">{slotCost} cr</strong>
            </span>
            <span
              className={`font-semibold tabular-nums ${
                insufficientCredits ? 'text-rose-600' : 'text-[#15803D] dark:text-emerald-400'
              }`}
            >
              Balance: {creditBalance} cr
            </span>
          </div>
          {selectedSlot && (
            <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D] dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                Selected: {activeDate} at {selectedSlot} ({selectedDuration} min • {selectedMode})
              </span>
            </div>
          )}
          <Button
            className="w-full"
            loading={bookingLoading}
            disabled={!selectedSlot || insufficientCredits}
            onClick={handleConfirm}
          >
            <Calendar className="h-4 w-4" />
            {insufficientCredits
              ? `Need ${slotCost} cr (Earn on Practice Platform)`
              : selectedSlot
              ? `Book Session Now (${slotCost} cr)`
              : 'Select a Time Slot Above'}
          </Button>
        </div>
      ) : pendingRequest ? (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-center text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            Your mentorship request is pending approval from {profile.fullName}. Once accepted, you
            can book sessions directly here.
          </div>
          <Link to="/requests" className="block">
            <Button variant="outline" className="w-full" size="sm">
              View Pending Request
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            Send a mentorship request first. Once accepted as a mentee, you can book 1:1 session
            slots directly here.
          </p>
          {selectedSlot && (
            <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D] dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                Selected: {activeDate} at {selectedSlot} ({selectedDuration} min • {selectedMode})
              </span>
            </div>
          )}
          <Button
            className="w-full"
            disabled={!selectedSlot}
            onClick={handleConfirm}
          >
            <Send className="h-4 w-4" />
            {selectedSlot ? 'Request Mentorship & Slot' : 'Select a Time Slot Above'}
          </Button>
        </div>
      )}
    </Card>
  );
};
