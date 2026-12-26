// Fetches the MongoDB binary once, before the parallel suites can race for its lock file.
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
    const server = await MongoMemoryServer.create();
    await server.stop();
};
