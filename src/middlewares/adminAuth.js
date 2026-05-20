const isAdminLoggedIn = (req, res, next) => {
    if (req.session && req.session.adminId) {
        return next();
    }
    // If not logged in, store the original URL and redirect to admin login
    req.session.returnTo = req.originalUrl;
    res.redirect('/admin/login');
};

module.exports = { isAdminLoggedIn };
