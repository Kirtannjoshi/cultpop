const User = require('../models/User');

module.exports = async function (req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: 'Authorization denied. User missing.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    // Allow if user is marked admin or has admin username/email
    if (user.role === 'admin' || user.username === 'admin' || user.email.includes('admin@')) {
      req.adminUser = user;
      return next();
    }

    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  } catch (err) {
    console.error('Admin middleware error:', err);
    return res.status(500).json({ error: 'Server error verifying admin status' });
  }
};
