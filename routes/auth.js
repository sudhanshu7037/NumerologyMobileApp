const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' });
};

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide name, email, and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password, // pre-save hashes it
      role: 'Vedic Seeker',
      level: 'Level 1',
      soulPath: 'Path Finder'
    });

    await user.save();
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      profile: {
        name: user.name,
        email: user.email,
        role: user.role,
        level: user.level,
        soulPath: user.soulPath
      }
    });
  } catch (e) {
    console.error('Registration API error:', e);
    res.status(500).json({ error: 'Server registration error.' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user._id);
    res.json({
      token,
      profile: {
        name: user.name,
        email: user.email,
        role: user.role,
        level: user.level,
        soulPath: user.soulPath
      }
    });
  } catch (e) {
    console.error('Login API error:', e);
    res.status(500).json({ error: 'Server login error.' });
  }
});

// UPDATE PROFILE
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, role } = req.body;
    const user = req.user;

    if (name) user.name = name.trim();
    if (role) user.role = role.trim();
    if (email) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail !== user.email) {
        const emailExists = await User.findOne({ email: normalizedEmail });
        if (emailExists) {
          return res.status(400).json({ error: 'Email is already taken.' });
        }
        user.email = normalizedEmail;
      }
    }

    await user.save();

    res.json({
      profile: {
        name: user.name,
        email: user.email,
        role: user.role,
        level: user.level,
        soulPath: user.soulPath
      }
    });
  } catch (e) {
    console.error('Update profile API error:', e);
    res.status(500).json({ error: 'Server update profile error.' });
  }
});

// RESET PASSWORD
router.put('/reset-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Please provide current and new password.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect current password.' });
    }

    user.password = newPassword; // pre-save hashes it
    await user.save();

    res.json({ message: 'Password reset successfully.' });
  } catch (e) {
    console.error('Reset password API error:', e);
    res.status(500).json({ error: 'Server reset password error.' });
  }
});

module.exports = router;
