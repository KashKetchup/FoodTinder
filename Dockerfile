FROM tomcat:11-jdk25-temurin

RUN rm -rf /usr/local/tomcat/webapps/ROOT

COPY backend/target/ROOT.war /usr/local/tomcat/webapps/ROOT.war

EXPOSE 8080

CMD ["catalina.sh", "run"]
