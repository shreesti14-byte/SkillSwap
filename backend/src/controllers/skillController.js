import mongoose from 'mongoose';
import Skill from '../models/Skill.js';
import SkillCategory from '../models/SkillCategory.js';
import Resource from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await SkillCategory.find(filter).sort({ name: 1 }).lean();

  const counts = await Skill.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    skillCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, isActive } = req.body;
  const slug = slugify(name);

  const exists = await SkillCategory.findOne({ $or: [{ name }, { slug }] });
  if (exists) {
    throw new ApiError(409, 'A skill category with this name already exists.');
  }

  const category = await SkillCategory.create({ name, slug, description, icon, isActive });
  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const updates = { ...req.body };
  if (updates.name) updates.slug = slugify(updates.name);

  const category = await SkillCategory.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    throw new ApiError(404, 'Skill category not found.');
  }

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const inUseCount = await Skill.countDocuments({ category: id });
  if (inUseCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete category while ${inUseCount} skill(s) reference it. Deactivate it instead.`
    );
  }

  const deleted = await SkillCategory.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Category not found.');
  }

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

export const getSkills = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    type = '',
    proficiency = '',
    userId = '',
    grouped = 'false',
    page = 1,
    limit = 30,
  } = req.query;

  const filter = {};
  if (type && ['teach', 'learn'].includes(type)) filter.type = type;
  if (proficiency) filter.proficiencyLevel = proficiency;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) filter.user = userId;

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await SkillCategory.findOne({ slug: category.toLowerCase() }).lean();
      if (catDoc) filter.category = catDoc._id;
    }
  }

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  if (grouped === 'true') {
    const allSkills = await Skill.find(filter)
      .populate('category', 'name slug icon')
      .populate('user', 'fullName profileImage headline averageRating status mode')
      .lean();

    const activeSkills = allSkills.filter((s) => s.user && s.user.status === 'active');
    const groupedMap = new Map();

    for (const skill of activeSkills) {
      const key = skill.slug;
      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          slug: skill.slug,
          name: skill.name,
          category: skill.category,
          mentorCount: 0,
          learnerCount: 0,
          mentors: [],
          sampleDescription: skill.description || '',
        });
      }
      const entry = groupedMap.get(key);
      if (skill.type === 'teach') {
        entry.mentorCount += 1;
        entry.mentors.push({
          ...skill.user,
          proficiencyLevel: skill.proficiencyLevel,
          yearsOfExperience: skill.yearsOfExperience,
          skillId: skill._id,
        });
      } else {
        entry.learnerCount += 1;
      }
      if (!entry.sampleDescription && skill.description) {
        entry.sampleDescription = skill.description;
      }
    }

    const catalog = Array.from(groupedMap.values()).sort(
      (a, b) => b.mentorCount - a.mentorCount || a.name.localeCompare(b.name)
    );

    return res.json({
      success: true,
      skills: catalog,
    });
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));

  const total = await Skill.countDocuments(filter);
  const skills = await Skill.find(filter)
    .populate('category', 'name slug icon')
    .populate('user', 'fullName profileImage headline averageRating experienceLevel availability mode')
    .sort({ createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum)
    .lean();

  res.json({
    success: true,
    skills,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getSkillDetail = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const skills = await Skill.find(query)
    .populate('category', 'name slug icon description')
    .populate(
      'user',
      'fullName profileImage headline bio professionOrEducation experienceLevel yearsOfExperience averageRating totalReviews availability mode status'
    )
    .lean();

  if (!skills.length) {
    throw new ApiError(404, 'Skill not found.');
  }

  const canonical = skills[0];
  const mentors = skills.filter(
    (s) => s.type === 'teach' && s.user && s.user.status === 'active'
  );
  const learners = skills.filter(
    (s) => s.type === 'learn' && s.user && s.user.status === 'active'
  );

  const regex = new RegExp(canonical.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const resources = await Resource.find({ relatedSkill: regex })
    .populate('uploadedBy', 'fullName profileImage')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  res.json({
    success: true,
    skill: {
      name: canonical.name,
      slug: canonical.slug,
      category: canonical.category,
      description: canonical.description,
      mentors,
      learners,
      resources,
    },
  });
});

export const createSkill = asyncHandler(async (req, res) => {
  const { name, type, category, description, proficiencyLevel, yearsOfExperience } = req.body;

  if (!mongoose.Types.ObjectId.isValid(category)) {
    throw new ApiError(400, 'Invalid skill category.');
  }

  const categoryDoc = await SkillCategory.findById(category);
  if (!categoryDoc) {
    throw new ApiError(404, 'Skill category not found.');
  }

  const slug = slugify(name);
  const existing = await Skill.findOne({ user: req.user._id, slug, type });
  if (existing) {
    throw new ApiError(409, `You already added "${name}" in your ${type} list.`);
  }

  const skill = await Skill.create({
    user: req.user._id,
    name,
    slug,
    type,
    category,
    description,
    proficiencyLevel,
    yearsOfExperience,
  });

  const populated = await Skill.findById(skill._id).populate('category', 'name slug icon');

  res.status(201).json({
    success: true,
    message: 'Skill added successfully.',
    skill: populated,
  });
});

export const updateSkill = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid skill ID.');
  }

  const skill = await Skill.findById(id);
  if (!skill) {
    throw new ApiError(404, 'Skill not found.');
  }

  if (String(skill.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own skills.');
  }

  const updates = { ...req.body };
  if (updates.name) updates.slug = slugify(updates.name);

  if (updates.category) {
    if (!mongoose.Types.ObjectId.isValid(updates.category)) {
      throw new ApiError(400, 'Invalid category ID.');
    }
    const categoryDoc = await SkillCategory.findById(updates.category);
    if (!categoryDoc) throw new ApiError(404, 'Category not found.');
  }

  const updated = await Skill.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug icon');

  res.json({
    success: true,
    message: 'Skill updated successfully.',
    skill: updated,
  });
});

export const deleteSkill = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid skill ID.');
  }

  const skill = await Skill.findById(id);
  if (!skill) {
    throw new ApiError(404, 'Skill not found.');
  }

  if (String(skill.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own skills.');
  }

  await Skill.findByIdAndDelete(id);
  res.json({
    success: true,
    message: 'Skill removed successfully.',
  });
});
