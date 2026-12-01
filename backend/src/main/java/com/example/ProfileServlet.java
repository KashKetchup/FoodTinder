package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.FTServlet;
import tinderBack.FTException;
import tinderBack.Profile;

public class ProfileServlet extends FTServlet{

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {
            String token = req.getParameter("Token");
            Profile profile = foodTinder.getProfile(token);
            String jsonOut;
            if (profile == null) {
            	jsonOut = "{\"state_flag\": \"1\"}";
            } else {
            	jsonOut = String.format(
	                "{\"id\": \"%d\"" + 
	                ", \"name\": \"%s\"" + 
	                ", \"birthday\": \"%s\"" + 
	                ", \"gender\": \"%s\"" +
	                ", \"height\": \"%d\"" +
	                ", \"weight\": \"%d\"" +
	                ", \"emain\": \"%s\"}",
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
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } finally {
            out.close();
        }
    }

    @Override 
    protected void service(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        String Method = req.getMethod();

        if ("UPDATE".equalsIgnoreCase(Method)) {
            doUpdate(req, resp);
        }
    }

    protected void doUpdate(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        try {
            String token = req.getParameter("Token");

            

            int id = Integer.parseInt(req.getParameter("id"));
            String name = req.getParameter("name");
            String birthday = req.getParameter("birthday");
            String gender = req.getParameter("gender");
            float height = Float.parseFloat(req.getParameter("height"));
            float weight = Float.parseFloat(req.getParameter("weight"));
            String email = req.getParameter("email");

            Profile updateProfile = new Profile(id, name, birthday, gender, height, weight, email);
            boolean result = foodTinder.updateProfile(token, updateProfile);

            if (result) {
                out.print("{\"state_flag\": \"1\", \"update_flag\": \"1\"}");
            } else {
                out.print("{\"state_flag\": \"1\", \"update_flag\": \"0\"}");
            }
        } catch (FTException fte) {
            System.out.println("ProfileServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": \"0\"}");
        }
    }
}
