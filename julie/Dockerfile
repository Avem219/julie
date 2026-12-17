# UNTESTED: written to match the app's requirements but NOT built or run during development (no Docker in the build sandbox).
# Build and smoke-test it yourself before relying on it:  docker build -t julie . && docker run -p 3000:3000 -e API_KEY_HASH_PEPPER=$(openssl rand -hex 32) -v julie-data:/data julie
FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY src ./src
COPY public ./public
RUN mkdir -p /data && chown -R node:node /data
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/julie.db STORAGE_LOCAL_DIR=/data/uploads
VOLUME /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.ts"]
