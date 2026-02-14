const express = require('express');
const db = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/projects/stats — must be before /:id
router.get('/stats', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'incomplete' THEN 1 ELSE 0 END) as incomplete
      FROM projects WHERE user_id = $1
    `, [req.user.id]);

    const stats = result.rows[0];
    res.json({
      total: parseInt(stats.total) || 0,
      completed: parseInt(stats.completed) || 0,
      incomplete: parseInt(stats.incomplete) || 0
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/projects
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM projects WHERE user_id = $1';
    const params = [req.user.id];
    let paramIndex = 2;

    if (status && ['completed', 'incomplete'].includes(status)) {
      query += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    query += ' ORDER BY updated_at DESC';

    const result = await db.query(query, params);
    res.json({ projects: result.rows });
  } catch (err) {
    console.error('Get projects error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/projects
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    const result = await db.query(
      'INSERT INTO projects (user_id, name, description) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, name.trim(), description || '']
    );

    res.status(201).json({ message: 'Project created.', project: result.rows[0] });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/projects/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status } = req.body;

    // Check ownership
    const existingResult = await db.query('SELECT * FROM projects WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    const existing = existingResult.rows[0];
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

    const result = await db.query(
      'UPDATE projects SET name = $1, description = $2, status = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 AND user_id = $5 RETURNING *',
      [updatedName, updatedDesc, updatedStatus, id, req.user.id]
    );

    res.json({ message: 'Project updated.', project: result.rows[0] });
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingResult = await db.query('SELECT * FROM projects WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    await db.query('DELETE FROM projects WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    res.json({ message: 'Project deleted.' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
