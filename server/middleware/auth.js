function requireAuth(req, res, next) {
  if ((typeof req.isAuthenticated === 'function' && req.isAuthenticated()) || req.user) {
    return next();
  }
  return res.status(401).json({ error: "Authentication required" });
}

function requireAdmin(req, res, next) {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ error: "Admin access required" });
}

module.exports = {
  requireAuth,
  requireAdmin
};
