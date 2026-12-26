// Mark bad input as 400, then let the global handler send the response
module.exports = (err, req, res, next) => {
    if (['ValidationError', 'CastError'].includes(err.name)) res.status(400);
    next(err);
};