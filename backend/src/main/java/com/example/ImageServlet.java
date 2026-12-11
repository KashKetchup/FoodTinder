package com.example;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import jakarta.servlet.ServletException;
import jakarta.servlet.ServletOutputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.FTServlet;

public class ImageServlet extends FTServlet {
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
resp.setContentType("image/jpeg");
        ServletOutputStream out = resp.getOutputStream();
        try {
            String path = req.getPathInfo();
            System.out.println(path);

            StringBuilder targetUrl = new StringBuilder("http://localhost:8000");
            targetUrl.append(path);

            String resultUrl = targetUrl.toString();
            System.out.println(resultUrl);
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(resultUrl))
                .header("Accept", "image/jpeg") // Запрашиваем именно JPEG
                .GET()
                .build();
            
            HttpResponse<InputStream> response = httpClient.send(request, 
                HttpResponse.BodyHandlers.ofInputStream());

            if (response.statusCode() == 200) {
                resp.setContentType("image/jpeg");
 
                InputStream in = response.body();
                in.transferTo(out);
                in.close();
            } else {
                throw new HttpConnectTimeoutException("Failed to retrieve image");
            }

        } catch (IllegalArgumentException iae) {
            System.out.println("ImageServlet: Illegal argument:\n" + iae.getMessage());
        } catch (InterruptedException e) {
            System.out.println("ImageServlet: Error accessing image server:\n" + e.getMessage());
        } finally {
            out.close();
        }
    }
}
