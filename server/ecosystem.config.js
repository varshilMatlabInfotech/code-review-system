require('dotenv').config();
const interpreter = process.env.PM2_INTERPRETER_NVM_BIN;
module.exports = {
    apps: [
      {
        name: "code-review",
        script: "index.js",
        ...(interpreter && {
            interpreter: interpreter
        }),
    },
  ],
};