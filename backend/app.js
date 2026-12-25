
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const taskRoutes = require("./routes/taskRoutes");
const activityRoutes = require("./routes/activityRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Member 4 - Task and Activity APIs
app.use("/api/tasks", taskRoutes);
app.use("/api/activities", activityRoutes);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CREAREMIND CRM backend is running successfully!"
  });
});

// Start server after database connection
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
};

startServer();
