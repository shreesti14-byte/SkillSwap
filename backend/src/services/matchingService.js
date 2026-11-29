import User from '../models/User.js';
import Skill from '../models/Skill.js';

const LEVEL_RANK = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
};

/**
 * Rule-based transparent mentor recommendation engine.
 * Scores active mentors based on:
 * 1. Matching skills (learner wants to learn <-> mentor teaches)
 * 2. Mentor proficiency relative to learner's experience level
 * 3. Overlapping availability (days & time slots)
 * 4. Shared interests
 * 5. Mentor rating
 */
export const getRecommendedMentorsForUser = async (currentUser, limit = 6) => {
  const userLearnSkills = await Skill.find({ user: currentUser._id, type: 'learn' }).lean();
  const learnSlugs = new Set(userLearnSkills.map((s) => s.slug));
  const learnNamesMap = new Map(userLearnSkills.map((s) => [s.slug, s.name]));
  const userInterests = new Set((currentUser.interests || []).map((i) => i.toLowerCase()));
  const userDays = new Set(currentUser.availability?.days || []);
  const userSlots = new Set(currentUser.availability?.timeSlots || []);
  const learnerRank = LEVEL_RANK[currentUser.experienceLevel] || 1;

  const mentors = await User.find({
    _id: { $ne: currentUser._id },
    status: 'active',
    mode: { $in: ['mentor', 'both'] },
  })
    .select('-password')
    .lean();

  if (!mentors.length) return [];

  const mentorIds = mentors.map((m) => m._id);
  const mentorTeachSkills = await Skill.find({
    user: { $in: mentorIds },
    type: 'teach',
  })
    .populate('category', 'name slug')
    .lean();

  const skillsByMentor = new Map();
  mentorTeachSkills.forEach((skill) => {
    const key = String(skill.user);
    if (!skillsByMentor.has(key)) skillsByMentor.set(key, []);
    skillsByMentor.get(key).push(skill);
  });

  const scored = mentors
    .map((mentor) => {
      const teachSkills = skillsByMentor.get(String(mentor._id)) || [];
      if (teachSkills.length === 0) return null;

      let score = 0;
      const reasons = [];

      // 1. Direct skill match
      const matchedSkills = teachSkills.filter((s) => learnSlugs.has(s.slug));
      if (matchedSkills.length > 0) {
        score += matchedSkills.length * 35;
        const firstMatchName =
          learnNamesMap.get(matchedSkills[0].slug) || matchedSkills[0].name;
        reasons.push(`teaches ${firstMatchName}`);
      }

      // 2. Proficiency vs learner level
      const mentorRank = LEVEL_RANK[mentor.experienceLevel] || 2;
      const maxSkillRank = teachSkills.reduce(
        (acc, s) => Math.max(acc, LEVEL_RANK[s.proficiencyLevel] || 2),
        1
      );
      if (maxSkillRank > learnerRank || mentorRank > learnerRank) {
        score += 20;
        reasons.push('fits your preferred learning level');
      } else if (maxSkillRank === learnerRank) {
        score += 10;
      }

      // 3. Shared interests
      const mentorInterests = (mentor.interests || []).map((i) => i.toLowerCase());
      const sharedInterests = mentorInterests.filter((i) => userInterests.has(i));
      const interestInTeachSkills = teachSkills.filter((s) =>
        userInterests.has(s.name.toLowerCase())
      );

      if (sharedInterests.length > 0 || interestInTeachSkills.length > 0) {
        score += 15 + sharedInterests.length * 5;
        const topic =
          interestInTeachSkills[0]?.name || sharedInterests[0];
        if (matchedSkills.length === 0 && topic) {
          reasons.push(`aligns with your interest in ${topic}`);
        }
      }

      // 4. Availability overlap
      const mentorDays = mentor.availability?.days || [];
      const mentorSlots = mentor.availability?.timeSlots || [];
      const dayOverlap = mentorDays.filter((d) => userDays.has(d));
      const slotOverlap = mentorSlots.filter((s) => userSlots.has(s));
      if (dayOverlap.length > 0 && slotOverlap.length > 0) {
        score += 18;
        reasons.push(`available on ${dayOverlap[0]}`);
      } else if (dayOverlap.length > 0 || slotOverlap.length > 0) {
        score += 8;
      }

      // 5. Mentor rating & activity bonus
      score += (mentor.averageRating || 0) * 4;
      if ((mentor.completedMentorshipsCount || 0) > 0) {
        score += Math.min(mentor.completedMentorshipsCount * 2, 10);
      }

      let matchExplanation = 'Experienced mentor with strong community feedback.';
      if (reasons.length > 0) {
        const joined = reasons.slice(0, 2).join(' and ');
        matchExplanation = `Matches because this mentor ${joined}.`;
      }

      return {
        ...mentor,
        skillsTaught: teachSkills,
        matchScore: Math.round(score),
        matchExplanation,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.matchScore - a.matchScore || (b.averageRating || 0) - (a.averageRating || 0))
    .slice(0, limit);

  return scored;
};
