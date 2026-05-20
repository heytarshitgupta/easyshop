const isCustomerLoggedIn = (req, res, next) => {
    if (req.session.customerId) {
        return next();
    }
    // Store original URL to redirect back after login
    req.session.returnTo = req.originalUrl;
    res.redirect('/customer/login');
};

module.exports = { isCustomerLoggedIn };
