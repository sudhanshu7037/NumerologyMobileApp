const express = require('express');
const Report = require('../models/Report');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// SAVE REPORT
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, dob, email, phone } = req.body;
    if (!name || !dob || !email || !phone) {
      return res.status(400).json({ error: 'Please provide all report details (name, dob, email, phone).' });
    }

    const report = new Report({
      userId: req.user._id,
      name,
      dob,
      email,
      phone
    });

    await report.save();

    // Return the updated list of all saved reports for the user
    const savedReports = await Report.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(201).json(savedReports);
  } catch (e) {
    console.error('Save report API error:', e);
    res.status(500).json({ error: 'Server save report error.' });
  }
});

// GET ALL USER SAVED REPORTS
router.get('/', authMiddleware, async (req, res) => {
  try {
    const savedReports = await Report.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(savedReports);
  } catch (e) {
    console.error('Get reports API error:', e);
    res.status(500).json({ error: 'Server get reports error.' });
  }
});

// DELETE SAVED REPORT
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const reportId = req.params.id;
    const deletedReport = await Report.findOneAndDelete({ _id: reportId, userId: req.user._id });
    
    if (!deletedReport) {
      return res.status(404).json({ error: 'Report not found or unauthorized.' });
    }

    // Return the updated list after deletion
    const savedReports = await Report.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(savedReports);
  } catch (e) {
    console.error('Delete report API error:', e);
    res.status(500).json({ error: 'Server delete report error.' });
  }
});

module.exports = router;
