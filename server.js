const { server } = require("./src/app");
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🚀 EASYSHOP running at: http://localhost:${PORT}`);
    console.log(`📡 Socket.io enabled for real-time updates`);
    console.log(`📂 Environment: ${process.env.NODE_ENV || 'development'}`);
});
