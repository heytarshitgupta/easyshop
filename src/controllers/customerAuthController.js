const Customer = require('../models/Customer');
const bcrypt = require('bcrypt');

const getRegister = (req, res) => {
    if (req.session.customerId) return res.redirect('/customer/dashboard');
    res.render('customer/register', { error: null });
};

const postRegister = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        
        const existingCustomer = await Customer.findOne({ email });
        if (existingCustomer) {
            return res.render('customer/register', { error: 'Email already registered.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const customer = new Customer({
            name,
            email,
            password: hashedPassword,
            phone
        });

        await customer.save();
        req.session.customerId = customer._id;
        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.redirect('/customer/dashboard');
        });
    } catch (err) {
        console.error(err);
        res.render('customer/register', { error: 'Registration failed.' });
    }
};

const getLogin = (req, res) => {
    if (req.session.customerId) return res.redirect('/customer/dashboard');
    res.render('customer/login', { error: null });
};

const postLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const customer = await Customer.findOne({ email });
        if (!customer) {
            return res.render('customer/login', { error: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, customer.password);
        if (!isMatch) {
            return res.render('customer/login', { error: 'Invalid email or password.' });
        }

        if (customer.isBlocked) {
            return res.render('customer/login', { error: 'Account blocked. Contact admin.' });
        }

        req.session.customerId = customer._id;
        
        const returnTo = req.session.returnTo || '/customer/dashboard';
        delete req.session.returnTo;
        
        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.redirect(returnTo);
        });
    } catch (err) {
        console.error(err);
        res.render('customer/login', { error: 'Login failed.' });
    }
};

const logout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error(err);
        }
        res.redirect('/');
    });
};

module.exports = {
    getRegister,
    postRegister,
    getLogin,
    postLogin,
    logout
};
