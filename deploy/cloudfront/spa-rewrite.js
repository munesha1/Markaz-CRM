// CloudFront Function (viewer request) — attach ONLY to the default (*) behavior
// that serves the React app from S3. Sends deep links like /dashboard or
// /customers to index.html so React Router can handle them.
// (Not attached to /api/*, so real API 404s still reach the browser.)
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // Anything without a file extension is a client-side route
  if (uri.indexOf(".") === -1) {
    request.uri = "/index.html";
  }

  return request;
}
