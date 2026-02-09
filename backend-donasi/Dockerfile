FROM oven/bun:latest

WORKDIR /app

# Copy package.json saja dulu (karena bun.lockb mungkin belum ada di laptopmu)
COPY package.json ./

# Install dependencies
RUN bun install

# Copy semua file lainnya
COPY . .

# Generate prisma client (supaya nestjs gak error)
RUN bunx prisma generate

EXPOSE 3001

# Pake perintah ini supaya container gak langsung mati kalau ada error awal
CMD ["bun", "--watch", "src/main.ts"]