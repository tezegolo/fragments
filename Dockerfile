# --- STAGE 1: Build Stage ---
# Optimization: Use 'alpine' for a smaller base image (Week 7 Best Practices)
# Optimization: Use 'AS build' to name the stage (Multi-stage builds reading)
FROM node:20-alpine AS build

LABEL maintainer="Ezegolo Tony <tezegolo@myseneca.ca>"
LABEL description="Fragments node.js microservice"

# Optimization: Reduce npm spam and disable color (from your current file)
ENV NPM_CONFIG_LOGLEVEL=warn
ENV NPM_CONFIG_COLOR=false

WORKDIR /app

# Optimization: Leverage Build Cache (Approach 2 in Marius's Guide)
# Copy only package files first. If these don't change, Docker skips 'npm install'
COPY package*.json ./

RUN npm install

# Copy the rest of the source code
COPY . .

# --- STAGE 2: Production Stage ---
# Optimization: Start a fresh stage to leave behind build tools (Multi-stage)
FROM node:20-alpine AS production

# Optimization: Set Node environment to production
ENV NODE_ENV=production
ENV PORT=8080

WORKDIR /app

# Optimization: Copy ONLY production dependencies (10 best practices reading)
# Using 'npm ci' ensures a clean, fast install based on package-lock.json
COPY --from=build /app/package*.json ./
RUN npm ci --only=production

# Optimization: Selective Copying (Multi-stage builds reading)
# We only copy the /src and /tests folders, not the whole project
COPY --from=build /app/src ./src
COPY --from=build /app/tests/.htpasswd ./tests/.htpasswd

# Optimization: Security - Create Ephemeral Containers (Building Best Practices)
# Use the built-in 'node' user instead of 'root' to reduce attack surface
#USER node

# Start the container
CMD ["npm", "start"]
