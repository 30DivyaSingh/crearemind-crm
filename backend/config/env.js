// Required environment variables
const requiredEnvVariables = ["MONGO_URI", "JWT_SECRET"];

// Check whether all required variables are available
const validateEnv = () => {
  const missingVariables = requiredEnvVariables.filter(
    (variable) => !process.env[variable]
  );

  // Stop the server if any required variable is missing
  if (missingVariables.length > 0) {
    console.error(
      `Missing required environment variables: ${missingVariables.join(", ")}`
    );

    process.exit(1);
  }

  console.log("Environment variables validated successfully!");
};

module.exports = validateEnv;