FROM node:22-alpine
WORKDIR /app
COPY . .
ENV DATA_DIR=/data NODE_ENV=production
RUN mkdir /data && chown node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
