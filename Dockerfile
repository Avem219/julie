# Build from the Julie repository root: docker build -t julie .
FROM node:22.18-slim
WORKDIR /app
COPY BACKEND/package.json ./BACKEND/package.json
COPY BACKEND/server ./BACKEND/server
COPY BACKEND/src ./BACKEND/src
COPY WEB/public ./WEB/public
WORKDIR /app/BACKEND
RUN mkdir -p /data && chown -R node:node /data
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/julie.db STORAGE_LOCAL_DIR=/data/uploads
VOLUME /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.ts"]
