function requireAdminKey(req, res, next) {
  const configuredKey = process.env.ADMIN_DASHBOARD_KEY;

  if (!configuredKey) {
    return res.status(500).send('Admin access is not configured. Set ADMIN_DASHBOARD_KEY in environment variables.');
  }

  const providedKey = req.headers['x-admin-key'] || req.query.key || req.body.adminKey;

  if (!providedKey || providedKey !== configuredKey) {
    return res.status(401).send('Unauthorized admin access.');
  }

  return next();
}

module.exports = requireAdminKey;
