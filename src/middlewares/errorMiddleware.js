// Global Error Handling Middleware
const errorMiddleware = (err, req, res, next) => {
    // If response already sent, delegate to default Express error handler
    if (res.headersSent) {
        return next(err);
    }
    const statusCode = err.statusCode || 500;
    console.error(`[ERROR] ${err.stack}`);
    
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error',
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
};

module.exports = errorMiddleware;
