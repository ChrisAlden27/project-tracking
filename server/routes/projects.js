const express = require('express');
const db = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/projects/stats — must be before /:id
router.get('/stats', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'incomplete' THEN 1 ELSE 0 END) as incomplete
      FROM projects WHERE user_id = ?
    `).get(req.user.id);

    res.json({
      total: stats.total || 0,
      completed: stats.completed || 0,
      incomplete: stats.incomplete || 0
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/projects
router.get('/', (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM projects WHERE user_id = ?';
    const params = [req.user.id];

    if (status && ['completed', 'incomplete'].includes(status)) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY updated_at DESC';

    const projects = db.prepare(query).all(...params);
    res.json({ projects });
  } catch (err) {
    console.error('Get projects error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/projects
router.post('/', (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    const stmt = db.prepare(
      'INSERT INTO projects (user_id, name, description) VALUES (?, ?, ?)'
    );
    const result = stmt.run(req.user.id, name.trim(), description || '');

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ message: 'Project created.', project });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/projects/:id
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status } = req.body;

    // Check ownership
    const existing = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const updatedName = name !== undefined ? name.trim() : existing.name;
    const updatedDesc = description !== undefined ? description : existing.description;
    const updatedStatus = status !== undefined ? status : existing.status;

    if (updatedStatus && !['completed', 'incomplete'].includes(updatedStatus)) {
      return res.status(400).json({ error: 'Status must be "completed" or "incomplete".' });
    }

    if (updatedName.length === 0) {
      return res.status(400).json({ error: 'Project name cannot be empty.' });
    }

    db.prepare(
      'UPDATE projects SET name = ?, description = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
    ).run(updatedName, updatedDesc, updatedStatus, id, req.user.id);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    res.json({ message: 'Project updated.', project });
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, req.user.id);
    res.json({ message: 'Project deleted.' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
