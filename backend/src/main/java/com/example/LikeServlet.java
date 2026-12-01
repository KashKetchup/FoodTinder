package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tomcatIntegration.FTServlet;

public class LikeServlet extends FTServlet {
    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {
            String token = req.getParameter("Token");
            int recipeId = Integer.parseInt(req.getParameter("Recipe_id"));
            if (recipeId >= 0) {
                if (foodTinder.checkToken(token)) {
                    boolean result = foodTinder.likeRecipe(token, recipeId);
                    if (result) {
                        out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"like_flag\": \"1\"}");
                    } else {
                        out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"like_flag\": \"0\"}");
                    }
                } else {
                    out.print("{\"state_flag\": \"1\", \"access_flag\": \"0\"}");
                }
            } else {
                throw new IllegalArgumentException("Recipe id less than 0");
            }
            
            
        } catch (FTException fte) {
            System.out.println("\nLikeServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } catch (IllegalArgumentException iae) {
            System.out.println("\nLikeServlet: Incorrect recipe id:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } finally {
            out.close();
        }
    }
    
}
