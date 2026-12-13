package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tomcatIntegration.FTServlet;

public class UntemperServlet extends FTServlet {
    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        try {
            String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            
            boolean result = foodTinder.untemperRecipes(token);
            if (result) {
                out.print("{\"state_flag\": 1, \"untemper_flag\": 1}");
            } else {
                out.print("{\"state_flag\": 1, \"untemper_flag\": 0}");
            }            
            
        } catch (FTException fte) {
            System.out.println("\nUntemperServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (IllegalArgumentException iae) {
            System.out.println("\nUntemperServlet: Incorrect recipe id:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } finally {
            out.close();
        }
        

    }
}
