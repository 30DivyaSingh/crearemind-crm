
const bcrypt = require("bcryptjs");

// Hash a password before storing it
const hashPassword = async (password) => {
  const saltRounds = 12;

  const hashedPassword = await bcrypt.hash(password, saltRounds);

  return hashedPassword;
};

// Compare entered password with stored hash
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

module.exports = {
  hashPassword,
  comparePassword
};
