# --- STAGE 1: Install dependencies & build the app ---
    FROM node:18-alpine AS builder

    # Set working directory
    WORKDIR /app
    
    # Install dependencies
    COPY package*.json ./
    RUN npm install --legacy-peer-deps
    
    # Copy source code
    COPY . .
    
    # Build the NestJS app
    RUN npm run build
    
    
    # --- STAGE 2: Run the app using a smaller image ---
    FROM node:18-alpine
    
    # Set working directory
    WORKDIR /app
    
    # Copy only necessary files from builder
    COPY --from=builder /app/dist ./dist
    COPY --from=builder /app/node_modules ./node_modules
    COPY --from=builder /app/package*.json ./
    
    # Optional: copy .env if you use dotenv locally (not recommended in prod)
    # COPY .env .env
    
    # Expose the app port
    EXPOSE 3000
    
    # Start the app
    CMD ["node", "dist/main.js"]
    
 
    