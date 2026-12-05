package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;

import dto.ProfileRequest;
import dto.TokenRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.FTServlet;
import tinderBack.FTException;
import tinderBack.Profile;

public class ProfileServlet extends FTServlet {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {
            String token = objectMapper.readValue(req.getInputStream(), TokenRequest.class).token();
            
            Profile profile = foodTinder.getProfile(token);
            String jsonOut;
            
            if (profile.equals(null)) {
            	jsonOut = "{\"state_flag\": 1}";
            } else {

            	jsonOut = String.format(
	                "{\"id\": %d" + 
	                ", \"name\": \"%s\"" + 
	                ", \"birthday\": \"%s\"" + 
	                ", \"gender\": \"%s\"" +
	                ", \"height\": %f" +
	                ", \"weight\": %f" +
	                ", \"email\": \"%s\"}",
	                profile.id(), profile.name(),
                    profile.birthday(), profile.gender(),
                    profile.height(), profile.weight(),
                    profile.email());
            }
            out.print(jsonOut);
            out.flush();

        } catch (FTException fte) {
            System.out.println("\nProfileServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } finally {
            out.close();
        }
    }

    @Override 
    protected void service(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        String method = req.getMethod();
        System.out.println(method);
        if ("POST".equalsIgnoreCase(method)) {
            doPost(req, resp);
        }
        if ("UPDATE".equalsIgnoreCase(method)) {
            doUpdate(req, resp);
        }
    }

    protected void doUpdate(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        objectMapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

        try {
            ProfileRequest request = objectMapper.readValue(req.getInputStream(), 
                ProfileRequest.class);
            String token = request.token();

            Profile updateProfile = new Profile(request.id(), request.name(), 
                request.birthday(), request.gender(), request.height(), request.weight(),
                request.email());
            boolean result = foodTinder.updateProfile(token, updateProfile);
            if (result) {
                out.print("{\"state_flag\": 1, \"update_flag\": 1}");
            } else {
                out.print("{\"state_flag\": 1, \"update_flag\": 0}");
            }
        } catch (FTException fte) {
            System.out.println("ProfileServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": 0}");
        }
    }
}
