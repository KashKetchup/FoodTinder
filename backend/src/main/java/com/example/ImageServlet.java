package com.example;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.ImageRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletOutputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.FTServlet;

public class ImageServlet extends FTServlet {
    private ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
resp.setContentType("image/jpeg");
        ServletOutputStream out = resp.getOutputStream();
        try {
            Integer.parseInt(req.getParameter("recipeId"));
            Integer.parseInt(req.getParameter("imageId"));

            StringBuilder targetUrl = new StringBuilder("http://localhost:8000/recipes/");
            targetUrl.append(req.getParameter("recipeId") + "/" 
                + req.getParameter("imageId")+ ".jpeg");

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


    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("image/jpeg");
        ServletOutputStream out = resp.getOutputStream();
        try {
            ImageRequest imageRequest = objectMapper.readValue(req.getInputStream(),
                ImageRequest.class);
            
            StringBuilder targetUrl = new StringBuilder();

            int primalFolder = imageRequest.primalFolder();
            int groupId = imageRequest.groupId();
            int imageId = imageRequest.imageId();

            if (primalFolder == 1) {
                targetUrl.append("http://localhost:8000/recipes/" 
                    + Integer.toString(groupId) + "/" + Integer.toString(imageId) + ".jpeg");
            } else if (primalFolder == 2) {
                targetUrl.append("http://localhost:8000/other/" 
                    + Integer.toString(groupId) + "/" + Integer.toString(imageId) + ".jpeg");
            } else {
                throw new IllegalArgumentException("Uncorrect primal folder id");
            }

            String resultUrl = targetUrl.toString();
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
