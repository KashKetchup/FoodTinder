
FROM maven:3.9-eclipse-temurin-25 AS builder

RUN apt-get update && apt-get install -y curl && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y nodejs

WORKDIR /app

COPY . .

RUN mvn clean package

FROM tomcat:11-jdk25-temurin

RUN rm -rf /usr/local/tomcat/webapps/ROOT
COPY --from=builder /app/backend/target/ROOT.war /usr/local/tomcat/webapps/ROOT.war

EXPOSE 8080
CMD ["catalina.sh", "run"]
