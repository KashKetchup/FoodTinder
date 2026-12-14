FROM maven:3-eclipse-temurin-25-noble AS build
WORKDIR /build
COPY . .
RUN mvn clean package
FROM tomcat:11.0-jdk25-temurin
RUN rm -rf /usr/local/tomcat/webapps/* # это удаление содержимого weapps, ибо зачем нам всё это?
COPY --from=build /build/backend/target/ROOT.war папка_с_Tomcat/ROOT.war # переносим war файл от проекта в Tomcat
