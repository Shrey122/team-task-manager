const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect, adminOnly } = require('../middleware/auth');

// @route  POST /api/tasks - Create task (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, projectId, assignedTo } = req.body;

    if (!title || !projectId) {
      return res.status(400).json({ message: 'Title and project are required' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'todo',
      priority: priority || 'medium',
      dueDate,
      project: projectId,
      assignedTo,
      createdBy: req.user._id
    });

    await task.populate('assignedTo', 'name email');
    await task.populate('project', 'name');

    res.status(201).json({ message: 'Task created', task });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  GET /api/tasks - Get all tasks
router.get('/', protect, async (req, res) => {
  try {
    let tasks;

    if (req.user.role === 'admin') {
      tasks = await Task.find()
        .populate('assignedTo', 'name email')
        .populate('project', 'name')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 });
    } else {
      tasks = await Task.find({ assignedTo: req.user._id })
        .populate('assignedTo', 'name email')
        .populate('project', 'name')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 });
    }

    // Mark overdue tasks
    const now = new Date();
    tasks = tasks.map(task => {
      const t = task.toObject();
      t.isOverdue = t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now;
      return t;
    });

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  GET /api/tasks/dashboard - Dashboard stats
router.get('/dashboard', protect, async (req, res) => {
  try {
    let tasks;
    const now = new Date();

    if (req.user.role === 'admin') {
      tasks = await Task.find().populate('assignedTo', 'name email').populate('project', 'name');
    } else {
      tasks = await Task.find({ assignedTo: req.user._id }).populate('project', 'name');
    }

    const total = tasks.length;
    const todo = tasks.filter(t => t.status === 'todo').length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const done = tasks.filter(t => t.status === 'done').length;
    const overdue = tasks.filter(t => 
      t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now
    ).length;

    const overdueTasks = tasks.filter(t => 
      t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now
    );

    res.json({ stats: { total, todo, inProgress, done, overdue }, overdueTasks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  GET /api/tasks/:id - Get single task
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('project', 'name')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ task });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  PUT /api/tasks/:id - Update task
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Members can only update status
    if (req.user.role === 'member') {
      task.status = req.body.status || task.status;
    } else {
      // Admins can update everything
      const { title, description, status, priority, dueDate, assignedTo } = req.body;
      if (title) task.title = title;
      if (description) task.description = description;
      if (status) task.status = status;
      if (priority) task.priority = priority;
      if (dueDate) task.dueDate = dueDate;
      if (assignedTo) task.assignedTo = assignedTo;
    }

    await task.save();
    await task.populate('assignedTo', 'name email');
    await task.populate('project', 'name');

    res.json({ message: 'Task updated', task });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route  DELETE /api/tasks/:id - Delete task (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;