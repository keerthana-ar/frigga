require('dotenv').config();
const { connectDB } = require('./config/db');

// Connect to DB, then start the app
async function start() {
  await connectDB();
  const app = require('./app');
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
