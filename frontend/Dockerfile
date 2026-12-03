# Imagen de DESARROLLO: corre el servidor de Vite con recarga en caliente.
# En producción el frontend se publica como sitio estático (Vercel/Netlify), sin esta imagen.
FROM node:24-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev"]
