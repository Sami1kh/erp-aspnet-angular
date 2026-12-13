# Multi-stage build: Angular frontend + ASP.NET Core API in ONE image.
# The API serves the built SPA from wwwroot (see Program.cs MapFallbackToFile),
# so a single Render web service hosts both UI and API.

# --- Stage 1: build Angular (production build uses environment.prod.ts -> /api) ---
FROM node:22 AS frontend-build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npx ng build --configuration production

# --- Stage 2: build & publish the API with the SPA inside wwwroot ---
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS backend-build
WORKDIR /src
COPY . .
# Place the Angular build where the API serves static files from.
COPY --from=frontend-build /app/dist/frontend/browser ./src/ERP.API/wwwroot
RUN dotnet publish src/ERP.API/ERP.API.csproj -c Release -o /app/publish

# --- Stage 3: runtime ---
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=backend-build /app/publish .
# Render injects PORT (Program.cs binds it); 8080 is the local default.
EXPOSE 8080
ENTRYPOINT ["dotnet", "ERP.API.dll"]
