const jwt = require('jsonwebtoken');

function validateDownloadToken(req, res, next) {
  const { token } = req.params;

  if (!token) {
    return res.status(401).send('Invalid download token.');
  }

  try {
    const payload = jwt.verify(token, process.env.DOWNLOAD_TOKEN_SECRET);
    req.downloadPayload = payload;
    return next();
  } catch (error) {
    return res.status(401).send('Download link is invalid or expired.');
  }
}

module.exports = validateDownloadToken;
