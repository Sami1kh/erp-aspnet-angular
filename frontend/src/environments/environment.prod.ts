export const environment = {
  production: true,
  // Same-origin API: the Docker image serves the Angular build from the
  // ASP.NET app's wwwroot, so API calls go to relative /api/* paths.
  apiUrl: '/api'
};
