const isAuthenticated = (req, res, next) => {
    if (req.session.user) return next();
    res.redirect('/seller/login');
};

module.exports = { isAuthenticated };
