FROM oven/bun:latest

WORKDIR /app

# Copy package.json saja dulu (karena bun.lockb mungkin belum ada di laptopmu)
COPY package.json ./

# Install system dependencies for node-canvas
RUN apt-get update && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

# Install dependencies
RUN bun install

# Copy semua file lainnya
COPY . .

# Generate prisma client (supaya nestjs gak error)
RUN bunx prisma generate

# Final check for dependencies
RUN bun install

EXPOSE 3001

# Pake perintah ini supaya container gak langsung mati kalau ada error awal
CMD ["bun", "run", "start:dev"]