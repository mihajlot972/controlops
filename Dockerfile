# --- STAGE 1: Install dependencies & build the app ---
    FROM node:18-alpine AS builder

    WORKDIR /app
    
    # Pass API URL as build argument and set as env for Next.js
    ARG NEXT_PUBLIC_API_URL
    ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
    
    # Install dependencies
    COPY package*.json ./
    RUN npm install --legacy-peer-deps
    
    # Copy source code
    COPY . .
    
    # Build Next.js app
    RUN npm run build
    
    # --- STAGE 2: Production image ---
    FROM node:18-alpine
    
    WORKDIR /app
    
    # Copy only production dependencies
    COPY package*.json ./
    RUN npm install --production --legacy-peer-deps
    
    # Copy built Next.js app from builder
    COPY --from=builder /app/.next ./.next
    COPY --from=builder /app/public ./public
    COPY --from=builder /app/node_modules ./node_modules
    COPY --from=builder /app/package*.json ./
    
    EXPOSE 3000
       
    # Start Next.js in production mode
    CMD ["npm", "start"]
    