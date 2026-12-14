FROM maven:3-eclipse-temurin-25-noble AS build
WORKDIR /build
COPY . .
RUN mvn clean package
FROM tomcat:11.0-jdk25-temurin
RUN rm -rf /usr/local/tomcat/webapps/*
COPY --from=build /build/backend/target/ROOT.war папка с Tomcat/ROOT.war