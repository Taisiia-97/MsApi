# Backend image for Render (see render.yaml).
# Tests are skipped here because ApiMsApplicationTests needs a real MySQL; run `mvn test` locally.

FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/msapi-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 3000
# Sized for Render's free plan (512 MB): the heap gets 75% of the container's memory.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
