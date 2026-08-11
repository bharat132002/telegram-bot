// Standard response envelope used by every API in this project.
// status: 1 = success, 0 = failure, 2 = validation error
function sendResponse(res, status, message, data, httpCode) {
  const body = { status, message };
  if (status === 1) {
    body.data = data !== undefined ? data : {};
  } else if (status === 2) {
    body.error = data !== undefined ? data : {};
  }
  const code = httpCode || (status === 1 ? 200 : status === 2 ? 422 : 400);
  return res.status(code).json(body);
}

module.exports = sendResponse;
