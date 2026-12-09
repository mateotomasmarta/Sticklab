# syntax=docker/dockerfile:1

# --- Etapa 1: compilar con Maven y JDK 21 ---
FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app

# Primero solo el pom, para cachear las dependencias entre builds.
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q dependency:go-offline

COPY src src
# Los tests necesitan base de datos: se corren fuera de la imagen.
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package -DskipTests

# --- Etapa 2: correr el .jar solo con JRE 21 ---
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN groupadd --system sticklab && useradd --system --gid sticklab sticklab
USER sticklab

COPY --from=build /app/target/*.jar app.jar

# El plan gratis de Render tiene 512 MB: Java usa hasta el 75 % para el heap y deja el resto.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Xss512k"

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
