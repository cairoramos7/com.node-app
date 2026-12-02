const path = require('node:path');

module.exports = function (options) {
    return {
        ...options,
        resolve: {
            ...options.resolve,
            extensions: ['.ts', '.js', '.json'],
            tsConfig: path.resolve(__dirname, 'tsconfig.json'),
        },
    };
};
