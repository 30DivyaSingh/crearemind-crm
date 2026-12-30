// Empty is allowed. Otherwise 10 to 15 digits; +, spaces, hyphens and brackets are fine
module.exports = (value) => {
    if (!value) return true;
    const digits = value.replace(/\D/g, '').length;
    return /^\+?[\d\s()-]+$/.test(value) && digits >= 10 && digits <= 15;
};
