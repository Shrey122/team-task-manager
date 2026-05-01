const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

// @route  POST /api/projects - Create project (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const project = await Project.create({
      name,
      description,
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }]
    });

    res.status(201).json({ message: 'Project created', project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  GET /api/projects - Get all projects for logged in user
router.get('/', protect, async (req, res) => {
  try {
    let projects;

    if (req.user.role === 'admin') {
      projects = await Project.find()
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email');
    } else {
      projects = await Project.find({ 'members.user': req.user._id })
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email');
    }

    res.json({ projects });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  GET /api/projects/:id - Get single project
router.get('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  PUT /api/projects/:id - Update project (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name, description } = req.body;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true }
    );

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ message: 'Project updated', project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  DELETE /api/projects/:id - Delete project (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  POST /api/projects/:id/members - Add member to project (admin only)
router.post('/:id/members', protect, adminOnly, async (req, res) => {
  try {
    const { email, role } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if already a member
    const alreadyMember = project.members.find(
      m => m.user.toString() === user._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ message: 'User already a member' });
    }

    project.members.push({ user: user._id, role: role || 'member' });
    await project.save();

    res.json({ message: 'Member added successfully', project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  DELETE /api/projects/:id/members/:userId - Remove member (admin only)
router.delete('/:id/members/:userId', protect, adminOnly, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    project.members = project.members.filter(
      m => m.user.toString() !== req.params.userId
    );
    await project.save();

    res.json({ message: 'Member removed', project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/projects/users/all - Get all users (admin only)
router.get('/users/all', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;