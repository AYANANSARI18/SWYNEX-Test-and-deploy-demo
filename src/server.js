const { createApp } = require("./app");

const PORT = process.env.PORT || 3000;
// Render needs 0.0.0.0; on your own PC we stay private on 127.0.0.1
const HOST = process.env.RENDER ? "0.0.0.0" : "127.0.0.1";
createApp().listen(PORT, HOST, () => console.log(`API running at http://localhost:${PORT}`));
